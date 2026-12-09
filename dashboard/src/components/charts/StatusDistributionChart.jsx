import { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';
import { useChartTheme } from '../../hooks/useChartTheme';
import styles from '../../styles/modules/charts/Charts.module.scss';

export function StatusDistributionChart({ data }) {
    const chart = useChartTheme();

    const palette = useMemo(() => {
        const count = data?.labels?.length ?? 3;
        return count <= 2 ? ['#10b981', '#f43f5e'] : ['#10b981', '#f59e0b', '#f43f5e'];
    }, [data?.labels?.length]);

    const options = useMemo(() => ({
        chart: { type: 'donut', background: 'transparent' },
        theme: { mode: chart.mode },
        labels: data?.labels ?? ['Success', 'Client Error', 'Server Error'],
        colors: palette,
        stroke: { width: 2, colors: [chart.strokeColor] },
        dataLabels: {
            enabled: true,
            style: { fontSize: '13px', fontWeight: '600' },
            dropShadow: { enabled: false },
        },
        plotOptions: {
            pie: {
                donut: {
                    size: '70%',
                    labels: {
                        show: true,
                        name: { show: true, fontSize: '18px', color: chart.labelColor },
                        value: {
                            show: true,
                            fontSize: '24px',
                            fontWeight: 'bold',
                            color: chart.valueColor,
                            formatter: (val) => Number(val).toLocaleString(),
                        },
                        total: {
                            show: true,
                            label: 'Total Requests',
                            fontSize: '14px',
                            color: chart.labelColor,
                            formatter: (w) => w.globals.seriesTotals.reduce((a, b) => a + b, 0).toLocaleString(),
                        },
                    },
                },
            },
        },
        legend: { position: 'bottom', labels: { colors: chart.labelColor } },
        tooltip: {
            theme: chart.tooltipTheme,
            y: { formatter: (v) => `${Number(v).toLocaleString()} requests` },
        },
    }), [data?.labels, palette, chart.mode, chart.labelColor, chart.valueColor, chart.tooltipTheme, chart.strokeColor]);

    const series = useMemo(() => data?.values ?? [], [data?.values]);

    const isEmpty = !series.length || series.every((v) => v === 0);

    return (
        <Card className={styles.chartCard}>
            <CardHeader>
                <CardTitle>Status Code Distribution</CardTitle>
                <CardDescription>HTTP status code breakdown</CardDescription>
            </CardHeader>
            <CardContent>
                {isEmpty ? (
                    <div className={styles.emptyChart}>
                        <p>No request data available yet</p>
                        <span>Data will appear once API requests are ingested</span>
                    </div>
                ) : (
                    <Chart options={options} series={series} type="donut" height={310} />
                )}
            </CardContent>
        </Card>
    );
}
