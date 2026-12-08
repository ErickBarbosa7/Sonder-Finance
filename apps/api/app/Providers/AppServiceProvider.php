<?php

namespace App\Providers;

use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Requests\Policies\PurchaseRequestPolicy;
use App\Models\User;
use App\Support\Auth\TokenLifetime;
use App\Support\Tenancy\CurrentCompany;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(CurrentCompany::class);
        $this->app->scoped(CurrentSupplier::class);
    }

    /** Parámetros de ruta que siempre son ids numéricos. */
    private const NUMERIC_ROUTE_PARAMS = ['company', 'department', 'link', 'order', 'purchaseOrder', 'purchaseRequest', 'quotation', 'rfq', 'supplier', 'user'];

    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->isProduction());

        Gate::policy(PurchaseRequest::class, PurchaseRequestPolicy::class);

        // Un id que no es número responde 404, no un error 500 de la base de datos.
        Route::patterns(array_fill_keys(self::NUMERIC_ROUTE_PARAMS, '[0-9]+'));

        Sanctum::authenticateAccessTokensUsing(fn ($token, bool $isValid) => $isValid && ! TokenLifetime::isExpired($token)); // spec 051

        Password::defaults(fn () => Password::min(8)->letters()->numbers());

        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)
            ->by(strtolower((string) $request->input('email')).'|'.$request->ip())
            ->response(fn () => response()->json([
                'message' => 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.',
            ], 429)));

        ResetPassword::createUrlUsing(fn (User $user, string $token) => config('app.frontend_url').'/restablecer?'
            .http_build_query(['token' => $token, 'email' => $user->email]));
    }
}
