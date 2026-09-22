<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EmployeResource;
use App\Models\Employe;

class EmployeController extends Controller
{
    public function index()
    {
        $employes = Employe::where('actif', true)
            ->orderByRaw("role = 'owner' desc")
            ->orderBy('nom')
            ->get();

        return EmployeResource::collection($employes);
    }
}
