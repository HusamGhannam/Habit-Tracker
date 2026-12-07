<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Env;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    public function createApplication(): Application
    {
        if (Env::get('APP_ENV') !== 'testing') {
            throw new RuntimeException('Laravel tests require APP_ENV=testing.');
        }

        return parent::createApplication();
    }
}
