<?php

namespace App\Http\Middleware;

use App\Domain\Auth\Enums\UserType;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Fija la empresa activa a partir del header X-Company-Id.
 * Si el usuario solo pertenece a una empresa, el header es opcional.
 */
class ResolveCompany
{
    public function __construct(private CurrentCompany $current) {}

    public function handle(Request $request, Closure $next): Response
    {
        /** @var User $user */
        $user = $request->user();

        abort_if($user->type !== UserType::Company, 403, 'Esta sección es solo para empresas.');

        // Spec 047 · RN-3: con contraseña temporal solo se puede cambiarla (/auth/*).
        abort_if($user->must_change_password, 403, 'Crea tu contraseña para continuar.');

        $companies = $user->activeCompanies();
        $requested = $request->header('X-Company-Id');

        $company = $requested !== null
            ? $companies->firstWhere('id', (int) $requested)
            : ($companies->count() === 1 ? $companies->first() : null);

        abort_if($company === null, 403, 'No tienes acceso a esta empresa.');

        $this->current->set($company);

        return $next($request);
    }
}
