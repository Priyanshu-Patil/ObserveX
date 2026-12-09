import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui";
import { BarChart3, TrendingUp, Activity, Copy, Check } from "lucide-react";
import styles from "../styles/modules/TopEndpoints.module.scss";

function TopEndpoints({ endpoints = [], limit = 7 }) {
  const [copiedKey, setCopiedKey] = useState(null);

  const displayedEndpoints = limit ? endpoints.slice(0, limit) : endpoints;
  const hasServices = displayedEndpoints.some((ep) => Boolean(ep.serviceName));

  const handleCopy = (path, rowKey) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(path);
      setCopiedKey(rowKey);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const getMethodColor = (method) => {
    switch (method?.toUpperCase()) {
      case "GET":
        return styles.methodGet;
      case "POST":
        return styles.methodPost;
      case "PUT":
        return styles.methodPut;
      case "PATCH":
        return styles.methodPatch;
      case "DELETE":
        return styles.methodDelete;
      default:
        return styles.methodDefault;
    }
  };

  const getRankClass = (index) => {
    if (index === 0) return styles.rank1;
    if (index === 1) return styles.rank2;
    if (index === 2) return styles.rank3;
    return styles.rankOther;
  };

  if (!displayedEndpoints || displayedEndpoints.length === 0) {
    return (
      <Card className={styles.container}>
        <CardHeader className={styles.cardHeader}>
          <div className={styles.headerInfo}>
            <div className={styles.iconContainer}>
              <BarChart3 className={styles.icon} />
            </div>
            <div>
              <CardTitle>Top Endpoints</CardTitle>
              <CardDescription>Most active API endpoints by traffic volume</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className={styles.noDataContainer}>
            <div className={styles.noDataIcon}>
              <Activity className={styles.noDataIconSvg} />
            </div>
            <p className={styles.noDataText}>No endpoint traffic recorded yet</p>
            <p className={styles.noDataSubtext}>
              Real-time metrics will appear here as your services process incoming API hits
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={styles.container}>
      <CardHeader className={styles.cardHeader}>
        <div className={styles.headerContainer}>
          <div className={styles.headerInfo}>
            <div className={styles.iconContainer}>
              <BarChart3 className={styles.icon} />
            </div>
            <div>
              <CardTitle>Top Endpoints</CardTitle>
              <CardDescription>
                Most active API endpoints ranked by traffic volume and response latency
              </CardDescription>
            </div>
          </div>
          <div className={styles.headerBadge}>
            <TrendingUp className={styles.badgeIcon} />
            <span>Top {displayedEndpoints.length} Active</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className={styles.cardContent}>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.rankCol}>#</th>
                <th>Endpoint</th>
                {hasServices && <th>Service</th>}
                <th className={styles.numCol}>Requests</th>
                <th className={styles.numCol}>Avg Latency</th>
                <th className={styles.numCol}>Error Rate</th>
                <th className={styles.statusCol}>Status</th>
              </tr>
            </thead>
            <tbody>
              {displayedEndpoints.map((endpoint, index) => {
                const rowKey = `${endpoint.endpoint}-${endpoint.method}-${index}`;
                const errorRateNum = parseFloat(endpoint.errorRate || 0);
                const isHealthy = errorRateNum === 0;
                const isWarning = errorRateNum > 0 && errorRateNum < 5;
                const isCopied = copiedKey === rowKey;

                return (
                  <tr key={rowKey} className={styles.tableRow}>
                    <td className={styles.rankCol}>
                      <span className={`${styles.rankBadge} ${getRankClass(index)}`}>
                        {index + 1}
                      </span>
                    </td>

                    <td>
                      <div className={styles.endpointCell}>
                        <span className={`${styles.methodBadge} ${getMethodColor(endpoint.method)}`}>
                          {endpoint.method}
                        </span>
                        <code className={styles.endpointPath} title={endpoint.endpoint}>
                          {endpoint.endpoint}
                        </code>
                        <button
                          type="button"
                          className={styles.copyBtn}
                          onClick={() => handleCopy(endpoint.endpoint, rowKey)}
                          title="Copy endpoint path"
                          aria-label={`Copy ${endpoint.endpoint}`}
                        >
                          {isCopied ? (
                            <Check size={13} className={styles.copyCheck} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </div>
                    </td>

                    {hasServices && (
                      <td>
                        <span className={styles.serviceText}>
                          {endpoint.serviceName || "—"}
                        </span>
                      </td>
                    )}

                    <td className={styles.numCol}>
                      <span className={styles.numValue}>
                        {parseInt(endpoint.totalHits || 0, 10).toLocaleString()}
                      </span>
                    </td>

                    <td className={styles.numCol}>
                      <span className={styles.numValue}>
                        {endpoint.avgLatency ?? 0}
                        <span className={styles.unit}>ms</span>
                      </span>
                    </td>

                    <td className={styles.numCol}>
                      <span
                        className={`${styles.numValue} ${
                          isHealthy
                            ? styles.errorGood
                            : isWarning
                            ? styles.errorWarn
                            : styles.errorBad
                        }`}
                      >
                        {endpoint.errorRate ?? 0}%
                      </span>
                    </td>

                    <td className={styles.statusCol}>
                      <span
                        className={`${styles.healthBadge} ${
                          isHealthy
                            ? styles.healthGood
                            : isWarning
                            ? styles.healthWarn
                            : styles.healthError
                        }`}
                      >
                        <span className={styles.healthDot} />
                        {isHealthy ? "Healthy" : isWarning ? "Degraded" : "High Error"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default TopEndpoints;
