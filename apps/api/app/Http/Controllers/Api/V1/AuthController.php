<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Auth\Enums\ClientApp;
use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Actions\RegisterCompany;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\UpdatePreferencesRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Requests\Companies\RegisterCompanyRequest;
use App\Http\Resources\MeResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $client = ClientApp::from($request->string('client')->toString());
        $user = User::firstWhere('email', $request->string('email')->lower()->toString());

        if ($user === null || ! Hash::check($request->string('password')->toString(), $user->password)) {
            throw ValidationException::withMessages(['email' => 'Correo o contraseña incorrectos.']);
        }

        abort_unless($client->allows($user->type), 403, $client->rejectionMessage());
        abort_unless($user->isActiveInSupplier(), 403, 'Tu acceso a esta cuenta fue desactivado. Pide a tu equipo que lo active.'); // 023 · CA-3
        // Sin empresa activa el panel no puede cargar nada: se avisa al entrar en lugar de dejarlo en blanco.
        abort_if($user->type === UserType::Company && $user->activeCompanies()->isEmpty(), 403, 'Tu cuenta no tiene acceso a ninguna empresa. Pide a tu administrador que te invite de nuevo.');

        $device = $client === ClientApp::Web ? ($user->type === UserType::Supplier ? 'suppliers' : 'business') : $client->value;
        $token = $user->createToken($request->input('device_name') ?? $device)->plainTextToken;

        return response()->json(['token' => $token, 'user' => new MeResource($user)]);
    }

    /** Spec 019 · CA-2: registro público de empresa. */
    public function registerCompany(RegisterCompanyRequest $request, RegisterCompany $register): JsonResponse
    {
        /** @var array{company: array{name: string, rfc?: string|null}, user: array{name: string, email: string, password: string}} $data */
        $data = $request->validated();
        $user = $register->handle($data);

        return response()->json(['token' => $user->createToken('business')->plainTextToken, 'user' => new MeResource($user->fresh())], 201);
    }

    public function me(Request $request): MeResource
    {
        return new MeResource($request->user());
    }

    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    /** Spec 051 · CA-1: guarda el tema y el tamaño de texto en la cuenta. */
    public function updatePreferences(UpdatePreferencesRequest $request): MeResource
    {
        /** @var User $user */
        $user = $request->user();
        $user->forceFill(['preferences' => $request->validated()])->save();

        return new MeResource($user);
    }

    /** Spec 047 · CA-3: quien entró con contraseña temporal crea la suya. */
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->forceFill(['password' => $request->string('password')->toString(), 'must_change_password' => false])->save();
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['user' => new MeResource($user->refresh())]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink($request->only('email'));

        // Misma respuesta exista o no el correo (no revelar cuentas).
        return response()->json(['message' => 'Si el correo existe, te enviamos un enlace para restablecer tu contraseña.']);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                // Spec 010 · CA-4: following the emailed link proves the address and activates the account.
                $user->forceFill(['password' => $password, 'email_verified_at' => $user->email_verified_at ?? now()])->save();
                $user->tokens()->delete();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => 'El enlace no es válido o ya venció.']);
        }

        return response()->json(['message' => 'Tu contraseña se actualizó. Ya puedes iniciar sesión.']);
    }
}
