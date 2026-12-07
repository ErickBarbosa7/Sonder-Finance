<?php

namespace App\Http\Middleware;

use App\Domain\Auth\Enums\UserType;
use App\Models\User;
use App\Support\Tenancy\CurrentSupplier;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveSupplier
{
    public function __construct(private CurrentSupplier $current) {}

    public function handle(Request $request, Closure $next): Response
    {
        /** @var User $user */
        $user = $request->user();
        abort_if($user->type !== UserType::Supplier, 403, 'Esta sección es solo para proveedores.');

        $supplier = $user->supplier();
        abort_if($supplier === null, 403, 'Tu cuenta no tiene un proveedor asociado.');
        abort_unless($user->isActiveInSupplier(), 403, 'Tu acceso a esta cuenta fue desactivado. Pide a tu equipo que lo active.');
        abort_if($user->must_change_password, 403, 'Crea tu contraseña para continuar.'); // spec 053
        $this->current->set($supplier);

        return $next($request);
    }
}
