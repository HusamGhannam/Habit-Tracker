<?php

namespace App\Services;

use Illuminate\Contracts\Auth\Factory;
use Illuminate\Contracts\Session\Session;

final class AuthService
{
    public function __construct(private Factory $auth) {}

    public function logout(Session $session): void
    {
        $this->auth->guard('web')->logout();
        $session->invalidate();
        $session->regenerateToken();
    }
}
