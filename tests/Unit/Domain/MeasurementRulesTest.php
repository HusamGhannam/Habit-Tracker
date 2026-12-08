<?php

use App\Domain\Measurement\MeasurementRules;

test('exact valid measurements retain their value without floating point conversion', function (string $input, bool $decimal, string $expected) {
    expect((new MeasurementRules)->amount($input, $decimal))->toBe($expected);
})->with([
    ['1', false, '1.000'],
    ['10.0', false, '10.000'],
    ['0.001', true, '0.001'],
    ['999999999.999', true, '999999999.999'],
]);

test('invalid measurement strings are rejected before reaching PostgreSQL', function (string $input, bool $decimal) {
    expect(fn () => (new MeasurementRules)->amount($input, $decimal))->toThrow(InvalidArgumentException::class);
})->with([
    ['0.000', true],
    ['-0.1', true],
    ['1.001', false],
    ['0.0001', true],
    ['1000000000', true],
    ['1e2', true],
    ['NaN', true],
]);
