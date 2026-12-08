<?php

// Spec 051 · CA-1, CA-2, CA-5, CA-6, CA-7

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

beforeEach(function () {
    config(['sonder.session.idle_minutes' => 60, 'sonder.session.max_days' => 2]);
    $this->user = User::factory()->create();
    $this->token = $this->user->createToken('business')->plainTextToken;
});

it('saves preferences on the account and returns them in me (CA-1, CA-2)', function () {
    $this->withToken($this->token)->patchJson('/api/v1/auth/preferences', ['theme' => 'dark', 'text_size' => 'large'])
        ->assertOk()->assertJsonPath('data.preferences.theme', 'dark');

    $this->withToken($this->token)->getJson('/api/v1/auth/me')
        ->assertOk()->assertJsonPath('data.preferences', ['theme' => 'dark', 'text_size' => 'large']);
});

it('accepts the warm theme (spec 063 · CA-3, CA-4)', function () {
    $this->withToken($this->token)->patchJson('/api/v1/auth/preferences', ['theme' => 'warm', 'text_size' => 'normal'])
        ->assertOk()->assertJsonPath('data.preferences.theme', 'warm');
});

it('rejects unknown preference values', function () {
    $this->withToken($this->token)->patchJson('/api/v1/auth/preferences', ['theme' => 'neon', 'text_size' => 'large'])
        ->assertUnprocessable()->assertJsonValidationErrors('theme');
});

it('rejects a token that was idle too long (CA-5)', function () {
    PersonalAccessToken::query()->update(['last_used_at' => now()->subMinutes(61)]);

    $this->withToken($this->token)->getJson('/api/v1/auth/me')->assertUnauthorized();
});

it('keeps a recently used token alive and renews it (CA-6)', function () {
    PersonalAccessToken::query()->update(['last_used_at' => now()->subMinutes(59), 'created_at' => now()->subDay()]);

    $this->withToken($this->token)->getJson('/api/v1/auth/me')->assertOk();
    expect(PersonalAccessToken::first()->last_used_at->gt(now()->subMinutes(5)))->toBeTrue();
});

it('rejects a token past its absolute lifetime even if used recently (CA-7)', function () {
    PersonalAccessToken::query()->update(['last_used_at' => now()->subMinute(), 'created_at' => now()->subDays(3)]);

    $this->withToken($this->token)->getJson('/api/v1/auth/me')->assertUnauthorized();
});
