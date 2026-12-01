<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Companies\Enums\CompanyRole;
use App\Domain\Companies\Models\Department;
use App\Http\Controllers\Controller;
use App\Http\Requests\Companies\DepartmentRequest;
use App\Http\Resources\DepartmentResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class DepartmentController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return DepartmentResource::collection(
            Department::with('manager')->withCount('memberships')->orderBy('name')->get(),
        );
    }

    public function store(DepartmentRequest $request): DepartmentResource
    {
        return new DepartmentResource(Department::create($request->validated())->load('manager'));
    }

    public function show(Department $department): DepartmentResource
    {
        return new DepartmentResource($department->load('manager')->loadCount('memberships'));
    }

    public function update(DepartmentRequest $request, Department $department): DepartmentResource
    {
        $department->update($request->validated());

        return new DepartmentResource($department->load('manager'));
    }

    public function destroy(Request $request, Department $department): Response
    {
        abort_unless($request->user()?->hasAnyRole(CompanyRole::managers()), 403);
        $department->delete();

        return response()->noContent();
    }
}
