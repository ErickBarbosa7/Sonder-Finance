<?php

use App\Http\Controllers\Api\V1\AccountDeletionRequestController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CompanyController;
use App\Http\Controllers\Api\V1\CompanySupplierController;
use App\Http\Controllers\Api\V1\CompanyUserController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DepartmentController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PurchaseOrderController;
use App\Http\Controllers\Api\V1\PurchaseRequestController;
use App\Http\Controllers\Api\V1\RfqController;
use App\Http\Controllers\Api\V1\SupplierClientController;
use App\Http\Controllers\Api\V1\SupplierConnectionController;
use App\Http\Controllers\Api\V1\SupplierOrderController;
use App\Http\Controllers\Api\V1\SupplierPortalController;
use App\Http\Controllers\Api\V1\SupplierRfqController;
use App\Http\Controllers\Api\V1\SupplierTeamController;
use App\Http\Controllers\Api\V1\VisitedSectionController;
use App\Http\Middleware\ResolveCompany;
use App\Http\Middleware\ResolveSupplier;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => response()->json(['status' => 'ok']));

    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:login');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:login');

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::patch('/preferences', [AuthController::class, 'updatePreferences']);
            Route::post('/change-password', [AuthController::class, 'changePassword'])->middleware('throttle:login');
        });
    });

    Route::middleware('auth:sanctum')->prefix('me')->group(function () {
        Route::get('/visited-sections', [VisitedSectionController::class, 'index']);
        Route::post('/visited-sections', [VisitedSectionController::class, 'store'])->middleware('throttle:60,1');
    });

    Route::get('/supplier-categories', [SupplierPortalController::class, 'categories']);
    Route::post('/company/register', [AuthController::class, 'registerCompany'])->middleware('throttle:login');
    Route::post('/supplier/register', [SupplierPortalController::class, 'register'])->middleware('throttle:login');

    // Spec 040 · CA-8: eliminación de cuenta desde la landing (público, con límite).
    Route::post('/account-deletion-requests', [AccountDeletionRequestController::class, 'store'])
        ->middleware('throttle:5,1');

    // Portal de proveedores.
    Route::middleware(['auth:sanctum', ResolveSupplier::class])->prefix('supplier')->group(function () {
        Route::get('/dashboard', [SupplierPortalController::class, 'dashboard']);
        Route::get('/profile', [SupplierPortalController::class, 'profile']);
        Route::put('/profile', [SupplierPortalController::class, 'updateProfile']);
        Route::get('/invitations', [SupplierPortalController::class, 'invitations']);
        Route::post('/invitations/{link}/{decision}', [SupplierPortalController::class, 'respond'])
            ->whereNumber('link')->whereIn('decision', ['accept', 'reject']);
        Route::get('/team', [SupplierTeamController::class, 'index']);
        Route::post('/team', [SupplierTeamController::class, 'store'])->middleware('throttle:20,1');
        Route::patch('/team/{user}', [SupplierTeamController::class, 'update'])->whereNumber('user');
        Route::post('/team/{user}/password', [SupplierTeamController::class, 'password'])->whereNumber('user')->middleware('throttle:20,1');
        Route::post('/team/{user}/resend', [SupplierTeamController::class, 'resend'])->whereNumber('user')->middleware('throttle:10,1');
        Route::get('/clients/{company}', [SupplierClientController::class, 'show'])->whereNumber('company');
        Route::get('/company-directory', [SupplierConnectionController::class, 'directory']);
        Route::post('/companies/{company}/request', [SupplierConnectionController::class, 'request'])->whereNumber('company')->middleware('throttle:20,1');
        Route::get('/requests', [SupplierConnectionController::class, 'sent']);
        Route::delete('/requests/{link}', [SupplierConnectionController::class, 'cancel'])->whereNumber('link');
        Route::get('/rfqs', [SupplierRfqController::class, 'index']);
        Route::get('/rfqs/{rfq}', [SupplierRfqController::class, 'show'])->whereNumber('rfq');
        Route::post('/rfqs/{rfq}/quotation', [SupplierRfqController::class, 'submit'])->whereNumber('rfq');
        Route::post('/rfqs/{rfq}/decline', [SupplierRfqController::class, 'decline'])->whereNumber('rfq');
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('/notifications/read-by-path', [NotificationController::class, 'readByPath']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'read'])->whereUuid('id');
        Route::get('/purchase-orders', [SupplierOrderController::class, 'index']);
        Route::get('/purchase-orders/{order}', [SupplierOrderController::class, 'show'])->whereNumber('order');
        Route::get('/purchase-orders/{order}/pdf', [SupplierOrderController::class, 'pdf'])->whereNumber('order');
        Route::post('/purchase-orders/{order}/status', [SupplierOrderController::class, 'advance'])->whereNumber('order');
        Route::post('/purchase-orders/{order}/decline', [SupplierOrderController::class, 'decline'])->whereNumber('order');
    });

    // Rutas de empresa: requieren empresa activa (X-Company-Id).
    Route::middleware(['auth:sanctum', ResolveCompany::class])->group(function () {
        Route::get('/company', [CompanyController::class, 'show']);
        Route::put('/company', [CompanyController::class, 'update']);
        Route::apiResource('departments', DepartmentController::class);
        Route::get('/users', [CompanyUserController::class, 'index']);
        Route::get('/users/options', [CompanyUserController::class, 'options']);
        Route::post('/users', [CompanyUserController::class, 'store']);
        Route::patch('/users/{user}', [CompanyUserController::class, 'update'])->whereNumber('user');
        Route::post('/users/{user}/password', [CompanyUserController::class, 'assignPassword'])->whereNumber('user')->middleware('throttle:20,1');
        Route::post('/users/{user}/resend', [CompanyUserController::class, 'resend'])->whereNumber('user')->middleware('throttle:10,1');
        Route::patch('/users/{user}/email', [CompanyUserController::class, 'changeEmail'])->whereNumber('user')->middleware('throttle:20,1');

        Route::get('/dashboard', DashboardController::class);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('/notifications/read-by-path', [NotificationController::class, 'readByPath']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'read'])->whereUuid('id');

        Route::get('/purchase-requests', [PurchaseRequestController::class, 'index']);
        Route::post('/purchase-requests', [PurchaseRequestController::class, 'store']);
        Route::get('/purchase-requests/{purchaseRequest}', [PurchaseRequestController::class, 'show']);
        Route::post('/purchase-requests/{purchaseRequest}/approve', [PurchaseRequestController::class, 'approve']);
        Route::post('/purchase-requests/{purchaseRequest}/reject', [PurchaseRequestController::class, 'reject']);
        Route::post('/purchase-requests/{purchaseRequest}/cancel', [PurchaseRequestController::class, 'cancel']);

        Route::get('/supplier-directory', [CompanySupplierController::class, 'directory']);
        Route::get('/supplier-requests', [CompanySupplierController::class, 'requests']);
        Route::post('/supplier-requests/{link}/{decision}', [CompanySupplierController::class, 'respond'])->whereNumber('link')->whereIn('decision', ['accept', 'reject']);
        Route::get('/suppliers', [CompanySupplierController::class, 'index']);
        Route::post('/suppliers', [CompanySupplierController::class, 'store']);
        Route::post('/suppliers/{supplier}/invite', [CompanySupplierController::class, 'invite']);
        Route::patch('/suppliers/{supplier}', [CompanySupplierController::class, 'update']);
        Route::delete('/suppliers/{supplier}', [CompanySupplierController::class, 'destroy']);
        Route::post('/suppliers/{supplier}/password', [CompanySupplierController::class, 'assignPassword'])->middleware('throttle:20,1');
        Route::post('/suppliers/{supplier}/resend-invite', [CompanySupplierController::class, 'resendInvite']);

        Route::get('/rfqs', [RfqController::class, 'index']);
        Route::post('/rfqs', [RfqController::class, 'store']);
        Route::get('/rfqs/{rfq}', [RfqController::class, 'show']);
        Route::get('/rfqs/{rfq}/comparison', [RfqController::class, 'comparison']);
        Route::post('/rfqs/{rfq}/award', [RfqController::class, 'award']);
        Route::post('/rfqs/{rfq}/suppliers/{supplier}/quotation', [RfqController::class, 'capture']);
        Route::get('/rfqs/{rfq}/quotations/{quotation}/attachment', [RfqController::class, 'attachment']);
        Route::post('/rfqs/{rfq}/cancel', [RfqController::class, 'cancel']);

        Route::get('/purchase-orders', [PurchaseOrderController::class, 'index']);
        Route::post('/purchase-orders', [PurchaseOrderController::class, 'store']);
        Route::post('/purchase-orders/draft', [PurchaseOrderController::class, 'storeDraft']);
        Route::patch('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'updateDraft'])->whereNumber('purchaseOrder');
        Route::post('/purchase-orders/{purchaseOrder}/issue', [PurchaseOrderController::class, 'issueDraft'])->whereNumber('purchaseOrder');
        Route::delete('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'destroyDraft'])->whereNumber('purchaseOrder');
        Route::get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show']);
        Route::get('/purchase-orders/{purchaseOrder}/pdf', [PurchaseOrderController::class, 'pdf']);
        Route::post('/purchase-orders/{purchaseOrder}/receipts', [PurchaseOrderController::class, 'receive']);
        Route::post('/purchase-orders/{purchaseOrder}/reopen', [PurchaseOrderController::class, 'reopen']);
    });
});
