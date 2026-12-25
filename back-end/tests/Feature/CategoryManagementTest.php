<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CategorySeeder::class);
    }

    public function test_user_can_retrieve_default_categories(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->getJson('/api/v1/categories');

        $response
            ->assertOk()
            ->assertJsonFragment(['name' => 'Food & Dining', 'type' => 'expense', 'is_system' => true])
            ->assertJsonFragment(['name' => 'Salary', 'type' => 'income', 'is_system' => true]);

        $this->actingAs($user)
            ->getJson('/api/v1/categories?type=income')
            ->assertOk()
            ->assertJsonMissing(['type' => 'expense']);
    }

    public function test_user_can_create_custom_category(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/categories', [
                'name' => 'Pets',
                'type' => 'expense',
                'icon' => 'paw-print',
                'color' => '#36B887',
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Pets')
            ->assertJsonPath('data.is_system', false)
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseHas('categories', [
            'user_id' => $user->id,
            'name' => 'Pets',
            'type' => 'expense',
        ]);
    }

    public function test_user_cannot_modify_system_categories(): void
    {
        $user = User::factory()->create();
        $category = Category::query()->whereNull('user_id')->where('name', 'Salary')->first();

        $this->actingAs($user)
            ->putJson("/api/v1/categories/{$category->id}", ['name' => 'Paycheck'])
            ->assertForbidden();

        $this->actingAs($user)
            ->patchJson("/api/v1/categories/{$category->id}/archive")
            ->assertForbidden();
    }

    public function test_user_cannot_access_another_users_custom_category(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $category = Category::factory()->for($owner)->expense()->create([
            'name' => 'Secret',
        ]);

        $this->actingAs($intruder)
            ->putJson("/api/v1/categories/{$category->id}", ['name' => 'Stolen'])
            ->assertNotFound();

        $this->actingAs($intruder)
            ->patchJson("/api/v1/categories/{$category->id}/archive")
            ->assertNotFound();

        $this->actingAs($intruder)
            ->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonMissing(['name' => 'Secret']);
    }

    public function test_user_can_update_and_archive_custom_category(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->for($user)->expense()->create([
            'name' => 'Hobbies',
        ]);

        $this->actingAs($user)
            ->putJson("/api/v1/categories/{$category->id}", ['name' => 'Crafts'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Crafts');

        $this->actingAs($user)
            ->patchJson("/api/v1/categories/{$category->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);
    }
}
