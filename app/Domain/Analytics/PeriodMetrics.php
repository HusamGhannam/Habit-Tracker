<?php

namespace App\Domain\Analytics;

use App\Domain\Progress\ProgressResult;
use Brick\Math\BigRational;

final class PeriodMetrics
{
    public int $eligible = 0;

    public int $participated = 0;

    public int $completed = 0;

    private BigRational $normalized;

    public function __construct()
    {
        $this->normalized = BigRational::zero();
    }

    /** Accumulate a finished eligible period contained in the selected range. */
    public function add(ProgressResult $progress): void
    {
        $this->eligible++;
        $this->participated += (int) $progress->participated();
        $this->completed += (int) $progress->achieved();
        $this->normalized = $this->normalized->plus($progress->normalizedPercentage);
    }

    /** @return array{participation_rate: ?BigRational, completion_rate: ?BigRational, average_normalized_progress: ?BigRational} */
    public function rates(): array
    {
        return [
            'participation_rate' => $this->eligible === 0 ? null : BigRational::of($this->participated * 100)->dividedBy($this->eligible),
            'completion_rate' => $this->eligible === 0 ? null : BigRational::of($this->completed * 100)->dividedBy($this->eligible),
            'average_normalized_progress' => $this->eligible === 0 ? null : $this->normalized->dividedBy($this->eligible),
        ];
    }

    /** @param iterable<self> $habits */
    public static function equalWeightRates(iterable $habits): array
    {
        $sums = (new self)->rates();
        $withData = 0;
        foreach ($habits as $habit) {
            if ($habit->eligible === 0) {
                continue;
            }
            $withData++;
            foreach ($habit->rates() as $rate => $value) {
                $sums[$rate] = ($sums[$rate] ?? BigRational::zero())->plus($value);
            }
        }

        return array_map(fn (?BigRational $sum) => $sum?->dividedBy($withData), $sums);
    }
}
