import { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';
import { useChartTheme } from '../../hooks/useChartTheme';
import styles from '../../styles/modules/charts/Charts.module.scss';

export function ServiceTrafficChart({ topEndpoints = [] }) {
    const chart = useChartTheme();

    const { services, successData, errorData } = useMemo(() => {
        const map = new Map();
        for (const ep of topEndpoints) {
            const name = ep.serviceName || 'unknown';
            const total = Number(ep.totalHits) || 0;
            const errs = Number(ep.errorHits) || 0;
            const cur = map.get(name) ?? { name, success: 0, errors: 0, total: 0 };
            cur.success += Math.max(0, total - errs);
            cur.errors += errs;
            cur.total += total;
            map.set(name, cur);
        }

        const top = Array.from(map.values())
            .sort((a, b) => b.total - a.total)
            .slice(0, 8);

        return {
            services: top.map((s) => s.name),
            successData: top.map((s) => s.success),
            errorData: top.map((s) => s.errors),
        };
    }, [topEndpoints]);

    const options = useMemo(() => ({
        chart: {
            type: 'bar',
            stacked: true,
            toolbar: { show: false },
            background: 'transparent',
        },
        theme: { mode: chart.mode },
        plotOptions: {
            bar: {
                horizontal: true,
                borderRadius: 6,
                barHeight: '60%',
            },
        },
        dataLabels: { enabled: false },
        grid: { borderColor: chart.gridColor, strokeDashArray: 4 },
        xaxis: {
            categories: services,
            labels: {
                style: { colors: chart.labelColor },
                formatter: (v) => Number(v).toLocaleString(),
            },
        },
        yaxis: {
            labels: { style: { colors: chart.labelColor, fontSize: '12px' } },
        },
        colors: ['#10b981', '#f43f5e'],
        tooltip: {
            theme: chart.tooltipTheme,
            y: { formatter: (v) => `${Number(v).toLocaleString()} requests` },
        },
        legend: { labels: { colors: chart.labelColor } },
    }), [services, chart.mode, chart.labelColor, chart.gridColor, chart.tooltipTheme]);

    const series = useMemo(() => [
        { name: 'Success', data: successData },
        { name: 'Errors', data: errorData },
    ], [successData, errorData]);

    return (
        <Card className={styles.chartCard}>
            <CardHeader>
                <CardTitle>Service Traffic &amp; Reliability</CardTitle>
                <CardDescription>Top services split by successful vs failed requests</CardDescription>
            </CardHeader>
            <CardContent>
                <Chart options={options} series={series} type="bar" height={310} />
            </CardContent>
        </Card>
    );
}
