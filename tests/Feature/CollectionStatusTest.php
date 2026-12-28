<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use App\Services\JwtTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CollectionStatusTest extends TestCase
{
    use RefreshDatabase;

    private function token(User $user): string
    {
        return app(JwtTokenService::class)->issue($user)['access_token'];
    }

    public function test_default_status_filter_update_and_validation(): void
    {
        $user = User::factory()->create();
        $first = Media::create(['title' => 'First Demo', 'type' => 'Movie', 'genre' => 'Drama']);
        $second = Media::create(['title' => 'Second Demo', 'type' => 'Series', 'genre' => 'Mystery']);
        $base = "/api/users/{$user->id}/media";
        $token = $this->token($user);

        $this->withToken($token)->postJson("$base/{$first->id}", ['status' => 'COMPLETED'])
            ->assertOk()->assertJsonPath('data.status', 'PLANNED');
        $this->withToken($token)->postJson("$base/{$second->id}")->assertOk();
        $this->assertDatabaseHas('media_user', ['user_id' => $user->id, 'media_id' => $first->id, 'status' => 'PLANNED']);
        $this->withToken($token)->patchJson("$base/{$first->id}/status", ['status' => 'IN_PROGRESS'])
            ->assertOk()->assertJsonPath('data.status', 'IN_PROGRESS');
        $this->withToken($token)->getJson("$base?status=PLANNED")->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $second->id);
        $this->withToken($token)->getJson("$base?status=IN_PROGRESS")->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $first->id);
        $this->withToken($token)->patchJson("$base/{$first->id}/status", ['status' => 'COMPLETED'])->assertOk();
        $this->withToken($token)->getJson("$base?status=COMPLETED")->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.status', 'COMPLETED');
        $this->withToken($token)->getJson($base)->assertOk()->assertJsonCount(2, 'data');
        $this->withToken($token)->patchJson("$base/{$first->id}/status", ['status' => 'INVALID'])->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->withToken($token)->patchJson("$base/{$first->id}/status", [])->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->withToken($token)->getJson("$base?status=INVALID")->assertUnprocessable();
        $this->assertDatabaseHas('media_user', ['user_id' => $user->id, 'media_id' => $first->id, 'status' => 'COMPLETED']);
        $this->getJson('/api/media')->assertOk()->assertJsonMissingPath('data.0.status');
    }

    public function test_only_owner_can_modify_existing_collection(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $media = Media::create(['title' => 'Owner Demo', 'type' => 'Movie', 'genre' => 'Drama']);
        $owner->media()->attach($media->id);
        $base = "/api/users/{$owner->id}/media";
        $this->patchJson("$base/{$media->id}/status", ['status' => 'COMPLETED'])->assertUnauthorized();
        $this->withToken($this->token($other))->patchJson("$base/{$media->id}/status", ['status' => 'COMPLETED'])->assertForbidden();
        $this->withToken($this->token($other))->getJson($base)->assertForbidden();
        $this->withToken($this->token($other))->patchJson("/api/users/{$other->id}/media/{$media->id}/status", ['status' => 'COMPLETED'])->assertNotFound();
        $this->assertDatabaseHas('media_user', ['user_id' => $owner->id, 'media_id' => $media->id, 'status' => 'PLANNED']);
    }
}
