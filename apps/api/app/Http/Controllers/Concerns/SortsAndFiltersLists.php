<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Spec 044: shared sort and date-range filter for paginated lists.
 * Queries already carry the company scope; this only orders and narrows them.
 */
trait SortsAndFiltersLists
{
    /** @return array<string, list<string>> */
    protected function listRules(): array
    {
        return [
            'sort' => ['nullable', 'in:recent,oldest,name_asc,name_desc,amount_desc,amount_asc'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ];
    }

    /**
     * @template TModel of \Illuminate\Database\Eloquent\Model
     *
     * @param  Builder<TModel>  $query
     * @param  string|Expression|null  $name  column or subquery used for the A-Z sort
     * @param  string|null  $amount  column used for the amount sort
     * @return Builder<TModel>
     */
    protected function applyListFilters(Builder $query, Request $request, string|Expression|null $name = null, ?string $amount = null): Builder
    {
        $table = $query->getModel()->getTable();

        $query
            ->when($request->input('from'), fn ($q, $d) => $q->where("{$table}.created_at", '>=', Carbon::parse($d)->startOfDay()))
            ->when($request->input('to'), fn ($q, $d) => $q->where("{$table}.created_at", '<=', Carbon::parse($d)->endOfDay()));

        match ($request->input('sort')) {
            'oldest' => $query->oldest("{$table}.id"),
            'name_asc' => $name ? $query->orderBy($name)->orderByDesc("{$table}.id") : $query->latest("{$table}.id"),
            'name_desc' => $name ? $query->orderByDesc($name)->orderByDesc("{$table}.id") : $query->latest("{$table}.id"),
            'amount_desc' => $amount ? $query->orderByDesc($amount)->orderByDesc("{$table}.id") : $query->latest("{$table}.id"),
            'amount_asc' => $amount ? $query->orderBy($amount)->orderByDesc("{$table}.id") : $query->latest("{$table}.id"),
            default => $query->latest("{$table}.id"),
        };

        return $query;
    }
}
