function escapeMdCell(value) {
    return String(value ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatDate(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toISOString();
}

export function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export function buildAnalyticsMarkdown({
    stats = {},
    services = [],
    topEndpoints = [],
    recentActivity = [],
    dateRange = '24h',
    service = 'all',
}) {
    const totalHits = stats?.totalHits ?? 0;
    const errorRate = stats?.errorRate ?? 0;
    const successRate = (100 - errorRate).toFixed(2);
    const avgLatency = Number(stats?.avgLatency ?? 0).toFixed(2);
    const health = errorRate >= 5 ? 'Critical' : errorRate >= 1 ? 'Degraded' : 'Healthy';

    const windowText =
        dateRange === 'all'
            ? 'All recorded history'
            : `${formatDate(stats?.timeRange?.start)} to ${formatDate(stats?.timeRange?.end)}`;

    const lines = [
        '# ObserveX — Analytics Report',
        '',
        `> **Generated:** ${new Date().toISOString()}  `,
        `> **Date Range:** ${dateRange} (${windowText})  `,
        `> **Service Filter:** ${service === 'all' ? 'All Services' : service}  `,
        `> **Overall Health:** **${health}** (${successRate}% success rate)`,
        '',
        '---',
        '',
        '## Executive Summary',
        '',
        '| Metric | Value |',
        '| --- | ---: |',
        `| Total Requests | ${totalHits.toLocaleString()} |`,
        `| Successful Requests (2xx/3xx) | ${(stats?.successHits ?? 0).toLocaleString()} |`,
        `| Failed Requests (4xx/5xx) | ${(stats?.errorHits ?? 0).toLocaleString()} |`,
        `| Success Rate | ${successRate}% |`,
        `| Error Rate | ${errorRate.toFixed(2)}% |`,
        `| Average Latency | ${avgLatency} ms |`,
        `| Unique Services | ${(stats?.uniqueServices ?? 0).toLocaleString()} |`,
        `| Unique Endpoints | ${(stats?.uniqueEndpoints ?? 0).toLocaleString()} |`,
        '',
    ];

    // Service Breakdown
    const svcMap = new Map();
    for (const ep of topEndpoints) {
        const name = ep.serviceName || 'unknown';
        const cur = svcMap.get(name) ?? { serviceName: name, endpoints: 0, hits: 0, errors: 0, latSum: 0 };
        const hits = Number(ep.totalHits) || 0;
        const errors = Number(ep.errorHits) || 0;
        const avgLat = parseFloat(ep.avgLatency) || 0;
        cur.endpoints += 1;
        cur.hits += hits;
        cur.errors += errors;
        cur.latSum += avgLat * hits;
        svcMap.set(name, cur);
    }
    for (const s of services) {
        if (s && !svcMap.has(s)) {
            svcMap.set(s, { serviceName: s, endpoints: 0, hits: 0, errors: 0, latSum: 0 });
        }
    }

    const svcRows = Array.from(svcMap.values()).sort((a, b) => b.hits - a.hits);
    const totalSvcHits = svcRows.reduce((acc, s) => acc + s.hits, 0) || totalHits || 1;

    if (svcRows.length > 0) {
        lines.push('## Service Breakdown', '');
        lines.push('| Service | Endpoints | Requests | Traffic Share | Avg Latency | Errors | Error Rate |');
        lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
        for (const s of svcRows) {
            const share = s.hits > 0 ? ((s.hits / totalSvcHits) * 100).toFixed(1) : '0.0';
            const avgLat = s.hits > 0 ? (s.latSum / s.hits).toFixed(2) : '0.00';
            const errPct = s.hits > 0 ? ((s.errors / s.hits) * 100).toFixed(2) : '0.00';
            lines.push(
                `| ${escapeMdCell(s.serviceName)} | ${s.endpoints} | ${s.hits.toLocaleString()} | ${share}% | ${avgLat} ms | ${s.errors.toLocaleString()} | ${errPct}% |`
            );
        }
        lines.push('');
    }

    // Top Endpoints
    if (topEndpoints.length > 0) {
        lines.push('## Top Endpoints', '');
        lines.push('| Method | Endpoint | Service | Hits | Avg Latency | Errors | Error Rate |');
        lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: |');
        for (const ep of topEndpoints) {
            lines.push(
                `| \`${escapeMdCell(ep.method)}\` | \`${escapeMdCell(ep.endpoint)}\` | ${escapeMdCell(ep.serviceName)} | ${Number(ep.totalHits || 0).toLocaleString()} | ${ep.avgLatency} ms | ${Number(ep.errorHits || 0).toLocaleString()} | ${ep.errorRate}% |`
            );
        }
        lines.push('');
    }

    // Recent Time Buckets
    if (recentActivity.length > 0) {
        lines.push('## Recent Time-Bucket Activity', '');
        lines.push('| Time Bucket | Service | Method | Endpoint | Hits | Errors | Avg / Min / Max Latency |');
        lines.push('| --- | --- | --- | --- | ---: | ---: | ---: |');
        for (const b of recentActivity) {
            lines.push(
                `| ${escapeMdCell(formatDate(b.timeBucket))} | ${escapeMdCell(b.serviceName)} | \`${escapeMdCell(b.method)}\` | \`${escapeMdCell(b.endpoint)}\` | ${Number(b.totalHits || 0).toLocaleString()} | ${Number(b.errorHits || 0).toLocaleString()} | ${b.avgLatency} / ${b.minLatency} / ${b.maxLatency} ms |`
            );
        }
        lines.push('');
    }

    return lines.join('\n');
}

export function buildActivityLogsMarkdown(events = []) {
    const apiCount = events.filter((e) => e.type === 'api').length;
    const loginCount = events.filter((e) => e.type === 'login').length;

    const lines = [
        '# ObserveX — Activity & Audit Logs',
        '',
        `> **Generated:** ${new Date().toISOString()}  `,
        `> **Total Events:** ${events.length.toLocaleString()} (${apiCount} API telemetry · ${loginCount} auth/session)`,
        '',
        '---',
        '',
        '## Event Timeline',
        '',
        '| Timestamp | Type | Event | Details | Status / Latency |',
        '| --- | --- | --- | --- | --- |',
    ];

    for (const ev of events) {
        const ts = formatDate(ev.timestamp);
        const type = (ev.type || 'event').toUpperCase();
        const title = ev.title || ev.endpoint || ev.action || 'Event';
        const detail = ev.serviceName || ev.user || ev.ipAddress || ev.description || '—';
        const statusOrLat =
            ev.avgLatency != null
                ? `${ev.avgLatency} ms`
                : ev.status || (ev.totalHits != null ? `${ev.totalHits} hits` : '—');
        lines.push(
            `| ${escapeMdCell(ts)} | \`${escapeMdCell(type)}\` | ${escapeMdCell(title)} | ${escapeMdCell(detail)} | ${escapeMdCell(statusOrLat)} |`
        );
    }

    lines.push('');
    return lines.join('\n');
}
