<?php

namespace App\Http\Requests\Analytics;

use Illuminate\Foundation\Http\FormRequest;

final class AnalyticsRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        $date = ['required_if:range,custom', 'missing_unless:range,custom', 'string', 'date_format:Y-m-d'];

        return [
            'range' => ['sometimes', 'required', 'in:last_7_days,last_30_days,last_90_days,this_month,this_year,all_time,custom'],
            'from' => $date,
            'to' => $date,
            'include_archived' => ['sometimes', 'required', 'in:true,false,1,0'],
            'habit_id' => $this->routeIs('analytics.habit')
                ? ['missing']
                : ['required_if:mode,performance', 'filled', 'integer', 'min:1'],
            'bucket' => $this->routeIs('analytics.trends') ? ['sometimes', 'required', 'in:day,week,month'] : ['missing'],
            'mode' => $this->routeIs('analytics.heatmap') ? ['sometimes', 'required', 'in:activity,performance'] : ['missing'],
        ];
    }
}
