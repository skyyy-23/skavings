<?php

namespace App\Http\Controllers;

use App\Http\Requests\DashboardOverviewRequest;
use App\Http\Resources\DashboardOverviewResource;
use App\Services\DashboardService;

class DashboardController extends Controller
{
    public function __construct(private readonly DashboardService $dashboard) {}

    public function overview(DashboardOverviewRequest $request): DashboardOverviewResource
    {
        return new DashboardOverviewResource(
            $this->dashboard->overview(
                $request->user(),
                $request->safe()->only(['period', 'from', 'to']),
            ),
        );
    }
}
