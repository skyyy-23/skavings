<?php

namespace App\Services;

use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class CategoryService
{
    /**
     * @return Collection<int, Category>
     */
    public function listFor(User $user, ?string $type = null, bool $includeArchived = false): Collection
    {
        return Category::query()
            ->visibleTo($user)
            ->when($type, fn ($query) => $query->where('type', $type))
            ->when(! $includeArchived, fn ($query) => $query->where('is_active', true))
            ->orderByRaw('CASE WHEN user_id IS NULL THEN 0 ELSE 1 END')
            ->orderBy('type')
            ->orderBy('name')
            ->get();
    }

    /**
     * @param  array{name: string, type: string, icon?: string|null, color?: string|null}  $data
     */
    public function createCustom(User $user, array $data): Category
    {
        $this->assertUniqueName($user, $data['name'], $data['type']);

        $category = new Category($data);
        $category->user_id = $user->id;
        $category->is_active = true;
        $category->save();

        return $category;
    }

    /**
     * @param  array{name?: string, icon?: string|null, color?: string|null}  $data
     */
    public function updateCustom(Category $category, array $data): Category
    {
        if (isset($data['name'])) {
            $this->assertUniqueName(
                $category->user,
                $data['name'],
                $category->type,
                $category->id,
            );
        }

        $category->fill($data);
        $category->save();

        return $category->refresh();
    }

    public function archive(Category $category): Category
    {
        $category->is_active = false;
        $category->save();

        return $category->refresh();
    }

    private function assertUniqueName(User $user, string $name, string $type, ?int $ignoreId = null): void
    {
        $exists = Category::query()
            ->where('user_id', $user->id)
            ->where('type', $type)
            ->where('name', $name)
            ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'name' => ['You already have a category with this name and type.'],
            ]);
        }
    }
}
