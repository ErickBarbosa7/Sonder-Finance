<?php

namespace Database\Seeders;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Orders\Actions\IssueOrder;
use App\Domain\Orders\Actions\RegisterReceipt;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Actions\CreatePurchaseRequest;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Actions\AwardRfq;
use App\Domain\Sourcing\Actions\CreateRfq;
use App\Domain\Sourcing\Actions\SubmitQuotation;
use App\Domain\Sourcing\Enums\QuotationSource;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Seeder de demostración para probar la app desplegada (spec 050).
 * Determinista y sin factories: funciona con `composer install --no-dev`.
 * Se ejecuta solo con el comando `sonder:demo-seed`; no forma parte de DatabaseSeeder.
 */
class ShowcaseSeeder extends Seeder
{
    /** @var array<string, Company> */
    private array $companies = [];

    /** @var array<string, array<string, Department>> */
    private array $departments = [];

    /** @var array<string, User> */
    private array $users = [];

    /** @var array<string, Supplier> */
    private array $suppliers = [];

    public function __construct(private readonly string $password, private readonly bool $fresh = false) {}

    public static function demoExists(): bool
    {
        return Company::whereIn('rfc', ShowcaseData::companyRfcs())->exists();
    }

    public function run(): void
    {
        $this->call(RoleSeeder::class);

        if ($this->fresh) {
            $this->deleteDemoData();
        } elseif (self::demoExists()) {
            throw new RuntimeException('Los datos de demostración ya existen. Ejecuta con --fresh para recrearlos.');
        }

        $this->seedCompanies();
        $this->seedMembers();
        $this->seedSuppliers();
        $this->seedLinks();
        $this->seedRequests();

        app(CurrentCompany::class)->clear();
        setPermissionsTeamId(null);
    }

    private function seedCompanies(): void
    {
        foreach (ShowcaseData::COMPANIES as $key => $data) {
            $company = Company::updateOrCreate(['rfc' => $data['rfc']], $data);
            $this->companies[$key] = $company;

            foreach (ShowcaseData::DEPARTMENTS[$key] as $name) {
                $department = Department::withoutGlobalScopes()
                    ->where('company_id', $company->id)
                    ->where('name', $name)
                    ->first();

                if ($department === null) {
                    $department = Department::withoutGlobalScopes()->forceCreate([
                        'company_id' => $company->id,
                        'name' => $name,
                    ]);
                }

                $this->departments[$key][$name] = $department;
            }
        }
    }

    private function seedMembers(): void
    {
        foreach (ShowcaseData::MEMBERS as $member) {
            $company = $this->companies[$member['company']];

            $user = User::updateOrCreate(['email' => $member['email']], [
                'name' => $member['name'],
                'password' => $this->password,
                'type' => UserType::Company,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $company->users()->syncWithoutDetaching([
                $user->id => [
                    'department_id' => $this->departments[$member['company']][$member['department']]->id,
                    'is_active' => true,
                ],
            ]);

            setPermissionsTeamId($company->id);
            $user->syncRoles([$member['role']]);

            $this->users[$user->email] = $user;
        }

        setPermissionsTeamId(null);
    }

    private function seedSuppliers(): void
    {
        foreach (ShowcaseData::SUPPLIERS as $key => $data) {
            $supplier = Supplier::updateOrCreate(['rfc' => $data['rfc']], [
                'name' => $data['name'],
                'legal_name' => $data['legal_name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'address' => $data['address'],
                'city' => $data['city'],
                'categories' => $data['categories'],
                'description' => $data['description'],
                'has_portal' => $data['has_portal'],
                'onboarded_by_company_id' => $data['onboarded_by'] !== null
                    ? $this->companies[$data['onboarded_by']]->id
                    : null,
            ]);

            $this->suppliers[$key] = $supplier;

            if ($data['user'] === null) {
                continue;
            }

            $user = User::updateOrCreate(['email' => $data['user']['email']], [
                'name' => $data['user']['name'],
                'password' => $this->password,
                'type' => UserType::Supplier,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $supplier->users()->syncWithoutDetaching([$user->id => ['is_active' => true]]);
            $this->users[$user->email] = $user;
        }
    }

    private function seedLinks(): void
    {
        foreach (ShowcaseData::LINKS as $link) {
            $company = $this->companies[$link['company']];
            $supplier = $this->suppliers[$link['supplier']];
            $inviter = $this->users[$link['invited_by']];

            $company->suppliers()->syncWithoutDetaching([
                $supplier->id => [
                    'status' => $link['status'],
                    'initiated_by' => 'company',
                    'invited_by' => $inviter->id,
                    'invited_at' => now()->subDays(20),
                    'responded_at' => $link['responded'] ? now()->subDays(19) : null,
                ],
            ]);
        }
    }

    private function seedRequests(): void
    {
        foreach (ShowcaseData::REQUESTS as $companyKey => $requests) {
            app(CurrentCompany::class)->set($this->companies[$companyKey]);

            $admin = $this->userByRole($companyKey, 'admin');
            $buyer = $this->userByRole($companyKey, 'buyer');
            $requester = $this->userByRole($companyKey, 'requester');

            foreach ($requests as $data) {
                $request = app(CreatePurchaseRequest::class)->handle($requester, [
                    'title' => $data['title'],
                    'priority' => $data['priority'],
                    'needed_by' => now()->addDays($data['needed_in_days'])->toDateString(),
                    'justification' => $data['justification'] ?? null,
                    'items' => $data['items'],
                ]);

                $this->runFlow($request, $data, $buyer, $admin);
            }
        }
    }

    /** @param  array<string, mixed>  $data */
    private function runFlow(PurchaseRequest $request, array $data, User $buyer, User $admin): void
    {
        switch ($data['flow']) {
            case 'pending':
                return;

            case 'approved':
                $request->transitionTo(RequestStatus::Approved, $admin);

                return;

            case 'rejected':
                $request->transitionTo(RequestStatus::Rejected, $admin, $data['reason'] ?? null);

                return;

            case 'cancelled':
                $request->transitionTo(RequestStatus::Cancelled, $admin, $data['reason'] ?? null);

                return;

            case 'rfq_open':
                $request->transitionTo(RequestStatus::Approved, $admin);
                $this->createRfqWithQuotes($request, $data, $buyer);

                return;

            case 'rfq_awarded':
                $request->transitionTo(RequestStatus::Approved, $admin);
                ['rfq' => $rfq, 'quotes' => $quotes] = $this->createRfqWithQuotes($request, $data, $buyer);
                $winner = $quotes[$data['rfq']['award_to']];
                app(AwardRfq::class)->handle($rfq, $winner, $buyer, $data['rfq']['award_reason'] ?? null);

                $winner->load('rfq');
                $order = app(IssueOrder::class)->fromQuotation($winner, $buyer, $data['order']['notes'] ?? null);
                $this->advanceOrder($order, $data['order'], $buyer);

                return;

            case 'direct':
                $request->transitionTo(RequestStatus::Approved, $admin);
                $this->issueDirect($request, $data['order'], $buyer);

                return;
        }

        throw new RuntimeException("Flujo de solicitud desconocido: {$data['flow']}");
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{rfq: Rfq, quotes: array<string, Quotation>}
     */
    private function createRfqWithQuotes(PurchaseRequest $request, array $data, User $buyer): array
    {
        $rfqData = $data['rfq'];
        $supplierIds = array_map(
            fn (string $key) => $this->suppliers[$key]->id,
            array_column($rfqData['quotes'], 'supplier'),
        );

        $rfq = app(CreateRfq::class)->handle($buyer, [
            'purchase_request_id' => $request->id,
            'due_at' => now()->addDays($rfqData['due_in_days'])->setTime(17, 0)->toDateTimeString(),
            'notes' => $rfqData['notes'] ?? null,
            'supplier_ids' => $supplierIds,
        ]);

        $items = $request->items()->get()->values();
        $quotes = [];

        foreach ($rfqData['quotes'] as $quote) {
            $supplier = $this->suppliers[$quote['supplier']];
            $payload = [
                'tax_rate' => $quote['tax_rate'],
                'delivery_days' => $quote['delivery_days'],
                'payment_terms' => $quote['payment_terms'],
                'valid_until' => now()->addDays(20)->toDateString(),
                'notes' => $quote['notes'] ?? null,
                'items' => $items->map(fn ($item, int $index) => [
                    'purchase_request_item_id' => $item->id,
                    'unit_price' => $quote['prices'][$index],
                ])->all(),
            ];

            $quotation = $quote['via'] === 'capture'
                ? app(SubmitQuotation::class)->handle($rfq, $supplier, $buyer, $payload, [
                    'source' => QuotationSource::from($quote['source']),
                ])
                : app(SubmitQuotation::class)->handle($rfq, $supplier, $supplier->users()->firstOrFail(), $payload);

            $quotes[$quote['supplier']] = $quotation;
        }

        return ['rfq' => $rfq, 'quotes' => $quotes];
    }

    /** @param  array<string, mixed>  $order */
    private function issueDirect(PurchaseRequest $request, array $order, User $buyer): void
    {
        $supplier = $this->suppliers[$order['supplier']];
        $items = $request->items()->get()->values();

        $purchaseOrder = app(IssueOrder::class)->direct($buyer, [
            'purchase_request_id' => $request->id,
            'supplier_id' => $supplier->id,
            'tax_rate' => $order['tax_rate'],
            'delivery_days' => $order['delivery_days'],
            'payment_terms' => $order['payment_terms'],
            'notes' => $order['notes'] ?? null,
            'items' => $items->map(fn ($item, int $index) => [
                'purchase_request_item_id' => $item->id,
                'unit_price' => $order['prices'][$index],
            ])->all(),
        ]);

        $this->advanceOrder($purchaseOrder, $order, $buyer);
    }

    /** @param  array<string, mixed>  $config */
    private function advanceOrder(PurchaseOrder $order, array $config, User $buyer): void
    {
        $supplierUser = $order->supplier()->firstOrFail()->users()->firstOrFail();

        foreach ($config['advance'] ?? [] as $status) {
            $order->transitionTo(OrderStatus::from($status), $supplierUser);
        }

        if (empty($config['receipt'])) {
            return;
        }

        $items = $order->items()->get()->values();
        $lines = array_map(fn (array $line) => [
            'purchase_order_item_id' => $items[$line['index']]->id,
            'quantity' => $line['quantity'],
        ], $config['receipt']);

        app(RegisterReceipt::class)->handle($order, $buyer, $lines, $config['receipt_notes'] ?? null);
    }

    private function userByRole(string $companyKey, string $role): User
    {
        foreach (ShowcaseData::MEMBERS as $member) {
            if ($member['company'] === $companyKey && $member['role'] === $role) {
                return $this->users[$member['email']];
            }
        }

        throw new RuntimeException("No hay usuario {$role} para {$companyKey}.");
    }

    private function deleteDemoData(): void
    {
        $companyIds = Company::whereIn('rfc', ShowcaseData::companyRfcs())->pluck('id')->all();
        $supplierIds = Supplier::whereIn('rfc', ShowcaseData::supplierRfcs())->pluck('id')->all();
        $emails = ShowcaseData::emails();
        $userIds = User::whereIn('email', $emails)->pluck('id')->all();

        if ($companyIds !== []) {
            $requestIds = DB::table('purchase_requests')->whereIn('company_id', $companyIds)->pluck('id')->all();
            $rfqIds = DB::table('rfqs')->whereIn('company_id', $companyIds)->pluck('id')->all();
            $orderIds = DB::table('purchase_orders')->whereIn('company_id', $companyIds)->pluck('id')->all();

            if ($requestIds !== []) {
                DB::table('status_histories')->where('subject_type', PurchaseRequest::class)->whereIn('subject_id', $requestIds)->delete();
            }
            if ($rfqIds !== []) {
                DB::table('status_histories')->where('subject_type', Rfq::class)->whereIn('subject_id', $rfqIds)->delete();
            }
            if ($orderIds !== []) {
                DB::table('status_histories')->where('subject_type', PurchaseOrder::class)->whereIn('subject_id', $orderIds)->delete();
            }
        }

        if ($userIds !== []) {
            DB::table('notifications')->where('notifiable_type', User::class)->whereIn('notifiable_id', $userIds)->delete();
            DB::table('personal_access_tokens')->where('tokenable_type', User::class)->whereIn('tokenable_id', $userIds)->delete();
        }

        if ($emails !== []) {
            DB::table('password_reset_tokens')->whereIn('email', $emails)->delete();
        }

        if ($companyIds !== []) {
            Company::whereIn('id', $companyIds)->delete();
        }
        if ($supplierIds !== []) {
            Supplier::whereIn('id', $supplierIds)->delete();
        }
        if ($userIds !== []) {
            User::whereIn('id', $userIds)->delete();
        }
    }
}
