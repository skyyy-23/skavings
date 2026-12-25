<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCategoryRequest;
use App\Http\Requests\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Services\CategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function __construct(private readonly CategoryService $categories) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Category::class);

        $validated = $request->validate([
            'type' => ['sometimes', 'string', Rule::in(Category::TYPES)],
            'include_archived' => ['sometimes', 'boolean'],
        ]);

        return CategoryResource::collection(
            $this->categories->listFor(
                $request->user(),
                $validated['type'] ?? null,
                $request->boolean('include_archived'),
            ),
        );
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $category = $this->categories->createCustom(
            $request->user(),
            $request->safe()->only(['name', 'type', 'icon', 'color']),
        );

        return (new CategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateCategoryRequest $request, Category $category): CategoryResource
    {
        return new CategoryResource(
            $this->categories->updateCustom(
                $category,
                $request->safe()->only(['name', 'icon', 'color']),
            ),
        );
    }

    public function archive(Category $category): CategoryResource
    {
        $this->authorize('archive', $category);

        return new CategoryResource($this->categories->archive($category));
    }
}
