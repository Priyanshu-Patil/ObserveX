import { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';
import { useChartTheme } from '../../hooks/useChartTheme';
import styles from '../../styles/modules/charts/Charts.module.scss';

function formatBucketLabel(value, index) {
    if (!value) return `T${index + 1}`;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return `T${index + 1}`;
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function TrafficTrendChart({ recentActivity = [] }) {
    const chart = useChartTheme();

    const { categories, successSeries, errorSeries } = useMemo(() => {
        const ordered = [...recentActivity].reverse();
        const cats = [];
        const ok = [];
        const err = [];

        ordered.forEach((b, i) => {
            const total = Number(b.totalHits) || 0;
            const errors = Number(b.errorHits) || 0;
            cats.push(formatBucketLabel(b.timeBucket, i));
            ok.push(Math.max(0, total - errors));
            err.push(errors);
        });

        return { categories: cats, successSeries: ok, errorSeries: err };
    }, [recentActivity]);

    const options = useMemo(() => ({
        chart: {
            type: 'area',
            stacked: true,
            toolbar: { show: false },
            background: 'transparent',
        },
        theme: { mode: chart.mode },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2.5 },
        fill: {
            type: 'gradient',
            gradient: {
                shadeIntensity: 1,
                opacityFrom: 0.45,
                opacityTo: 0.05,
                stops: [0, 95, 100],
            },
        },
        grid: { borderColor: chart.gridColor, strokeDashArray: 4 },
        xaxis: {
            categories,
            labels: {
                show: categories.length <= 12,
                rotate: -25,
                style: { colors: chart.labelColor, fontSize: '11px' },
            },
        },
        yaxis: {
            labels: {
                style: { colors: chart.labelColor },
                formatter: (v) => Math.round(v).toLocaleString(),
            },
        },
        colors: ['#3b82f6', '#f43f5e'],
        tooltip: {
            theme: chart.tooltipTheme,
            y: { formatter: (v) => `${Number(v).toLocaleString()} hits` },
        },
        legend: { labels: { colors: chart.labelColor } },
    }), [categories, chart.mode, chart.labelColor, chart.gridColor, chart.tooltipTheme]);

    const series = useMemo(() => [
        { name: 'Success Hits', data: successSeries },
        { name: 'Error Hits', data: errorSeries },
    ], [successSeries, errorSeries]);

    return (
        <Card className={styles.chartCard}>
            <CardHeader>
                <CardTitle>Traffic &amp; Error Timeline</CardTitle>
                <CardDescription>Request volume and failures across recent time buckets</CardDescription>
            </CardHeader>
            <CardContent>
                <Chart options={options} series={series} type="area" height={310} />
            </CardContent>
        </Card>
    );
}
