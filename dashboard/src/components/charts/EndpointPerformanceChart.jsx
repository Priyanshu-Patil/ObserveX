import { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';
import { useChartTheme } from '../../hooks/useChartTheme';
import styles from '../../styles/modules/charts/Charts.module.scss';

export function EndpointPerformanceChart({ data }) {
    const chart = useChartTheme();

    const options = useMemo(() => ({
        chart: {
            type: 'bar',
            toolbar: { show: false },
            background: 'transparent',
        },
        theme: { mode: chart.mode },
        plotOptions: {
            bar: {
                horizontal: true,
                borderRadius: 6,
                barHeight: '58%',
                dataLabels: { position: 'top' },
            },
        },
        dataLabels: {
            enabled: true,
            offsetX: 6,
            style: { fontSize: '11px', colors: [chart.labelColor] },
            formatter: (v) => Number(v).toLocaleString(),
        },
        grid: { borderColor: chart.gridColor, strokeDashArray: 4 },
        xaxis: {
            categories: data?.endpoints ?? [],
            labels: { style: { colors: chart.labelColor } },
        },
        yaxis: {
            labels: { style: { colors: chart.labelColor, fontSize: '11px' } },
        },
        colors: ['#3b82f6'],
        fill: {
            type: 'gradient',
            gradient: {
                shade: chart.mode,
                type: 'horizontal',
                shadeIntensity: 0.2,
                opacityFrom: 0.95,
                opacityTo: 0.78,
                stops: [0, 100],
            },
        },
        tooltip: { theme: chart.tooltipTheme },
    }), [data?.endpoints, chart.mode, chart.labelColor, chart.gridColor, chart.tooltipTheme]);

    const series = useMemo(() => [
        { name: 'Total Hits', data: data?.hits ?? [] },
    ], [data?.hits]);

    return (
        <Card className={styles.chartCard}>
            <CardHeader>
                <CardTitle>Top Endpoints by Volume</CardTitle>
                <CardDescription>Most requested API endpoints</CardDescription>
            </CardHeader>
            <CardContent>
                <Chart options={options} series={series} type="bar" height={310} />
            </CardContent>
        </Card>
    );
}
