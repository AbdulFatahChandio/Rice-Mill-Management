const CHART_COLORS = ['#1e4630', '#4f8060', '#c9a227', '#d9c46c', '#9db9a4', '#856f35'];

function formatNumber(value, maximumFractionDigits = 0) {
  return new Intl.NumberFormat('en-PK', { maximumFractionDigits }).format(value);
}

function recordMonthKey(value) {
  const [year, month] = String(value || '').slice(0, 10).split('-').map(Number);
  if (!year || !month || month > 12) return null;
  return `${year}-${String(month).padStart(2, '0')}`;
}

function monthlyTotals(records, dateField) {
  return (Array.isArray(records) ? records : []).reduce((totals, record) => {
    const key = recordMonthKey(record[dateField]);
    if (key) totals.set(key, (totals.get(key) || 0) + Number(record.total_amount || 0));
    return totals;
  }, new Map());
}

function makeMonthlySeries(purchases, sales) {
  const now = new Date();
  const purchaseTotals = monthlyTotals(purchases, 'purchase_date');
  const saleTotals = monthlyTotals(sales, 'invoice_date');
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      key,
      label: new Intl.DateTimeFormat('en', { month: 'short' }).format(date),
      purchases: (purchaseTotals.get(key) || 0) / 100000,
      sales: (saleTotals.get(key) || 0) / 100000
    };
  });
}

function groupStock(rows, keyField) {
  const totals = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const name = row[keyField] || 'Unassigned';
    totals.set(name, (totals.get(name) || 0) + Number(row.quantity_kg || 0));
  });
  return [...totals.entries()].map(([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity);
}

function niceAxisMaximum(maximum) {
  if (maximum <= 0) return 1;
  const roughStep = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const fraction = roughStep / magnitude;
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * magnitude;
  return step * 4;
}

function ChartPanel({ title, loading, children }) {
  return (
    <section className="card dashboard-chart-card">
      <h2>{title}</h2>
      {loading ? <div className="loading-state chart-loading"><span className="spinner" />Loading chart…</div> : children}
    </section>
  );
}

function MonthlyPurchaseSaleChart({ purchases, sales }) {
  const months = makeMonthlySeries(purchases, sales);
  const maximum = Math.max(...months.flatMap((month) => [month.purchases, month.sales]));
  const axisMaximum = niceAxisMaximum(maximum);
  const plot = { left: 47, top: 14, width: 445, height: 156 };
  const groupWidth = plot.width / months.length;
  const barWidth = 19;

  return (
    <>
      <div className="chart-legend">
        <span><i className="legend-purchase" />Purchases</span>
        <span><i className="legend-sale" />Sales</span>
      </div>
      <svg className="dashboard-chart-svg monthly-chart-svg" viewBox="0 0 520 218" role="img" aria-label="Monthly purchase versus sale totals in lakh rupees">
        <text className="chart-axis-title" x="13" y="94" transform="rotate(-90 13 94)">Lakh Rs.</text>
        {[0, 1, 2, 3, 4].map((step) => {
          const value = axisMaximum * step / 4;
          const y = plot.top + plot.height - step * plot.height / 4;
          return (
            <g key={step}>
              <line className="chart-grid-line" x1={plot.left} x2={plot.left + plot.width} y1={y} y2={y} />
              <text className="chart-axis-label" x={plot.left - 7} y={y + 3} textAnchor="end">{formatNumber(value, 2)}</text>
            </g>
          );
        })}
        {months.map((month, index) => {
          const center = plot.left + groupWidth * (index + 0.5);
          const purchaseHeight = month.purchases / axisMaximum * plot.height;
          const saleHeight = month.sales / axisMaximum * plot.height;
          return (
            <g key={month.key}>
              <rect className="purchase-bar" x={center - barWidth - 2} y={plot.top + plot.height - purchaseHeight} width={barWidth} height={purchaseHeight}>
                <title>{`${month.label}: purchases ${formatNumber(month.purchases, 2)} lakh rupees`}</title>
              </rect>
              <rect className="sale-bar" x={center + 2} y={plot.top + plot.height - saleHeight} width={barWidth} height={saleHeight}>
                <title>{`${month.label}: sales ${formatNumber(month.sales, 2)} lakh rupees`}</title>
              </rect>
              <text className="chart-axis-label chart-month-label" x={center} y={plot.top + plot.height + 20} textAnchor="middle">{month.label}</text>
            </g>
          );
        })}
      </svg>
    </>
  );
}

function StockByProductChart({ rows }) {
  const grouped = groupStock(rows, 'product_name');
  const topProducts = grouped.slice(0, 5);
  if (grouped.length > 5) {
    topProducts.push({ name: 'Other', quantity: grouped.slice(5).reduce((sum, product) => sum + product.quantity, 0) });
  }
  const total = topProducts.reduce((sum, product) => sum + product.quantity, 0);
  const circumference = 2 * Math.PI * 53;
  let offset = 0;

  if (!total) return <div className="chart-empty">No stock records found</div>;

  return (
    <div className="product-chart-content">
      <svg className="product-donut" viewBox="0 0 220 180" role="img" aria-label="Current stock distribution by product">
        <circle className="donut-track" cx="110" cy="83" r="53" />
        {topProducts.map((product, index) => {
          const segment = product.quantity / total * circumference;
          const currentOffset = offset;
          offset += segment;
          return (
            <circle
              key={product.name}
              className="donut-segment"
              cx="110"
              cy="83"
              r="53"
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeDasharray={`${Math.max(0, segment - 2)} ${circumference}`}
              strokeDashoffset={-currentOffset}
              transform="rotate(-90 110 83)"
            >
              <title>{`${product.name}: ${formatNumber(product.quantity)} kg (${formatNumber(product.quantity / total * 100)}%)`}</title>
            </circle>
          );
        })}
        <text className="donut-total" x="110" y="80" textAnchor="middle">{formatNumber(total)}</text>
        <text className="donut-unit" x="110" y="98" textAnchor="middle">kg in stock</text>
      </svg>
      <div className="product-legend">
        {topProducts.map((product, index) => (
          <span key={product.name} title={`${product.name}: ${formatNumber(product.quantity)} kg`}>
            <i style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
            <span>{product.name}</span>
            <small>{formatNumber(product.quantity / total * 100)}%</small>
          </span>
        ))}
      </div>
    </div>
  );
}

function GodownStockChart({ rows }) {
  const godowns = groupStock(rows, 'godown_name');
  const maximum = godowns[0]?.quantity || 0;
  if (!maximum) return <div className="chart-empty">No godown stock found</div>;

  return (
    <div className="godown-stock-list">
      {godowns.map((godown) => (
        <div className="godown-stock-row" key={godown.name}>
          <div className="godown-stock-label"><strong>{godown.name}</strong><span>{formatNumber(godown.quantity)} kg</span></div>
          <div className="godown-stock-track"><span style={{ width: `${godown.quantity / maximum * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function DashboardCharts({ data, loading, error }) {
  return (
    <>
      {error && <div className="alert error-alert chart-alert" role="alert">Dashboard charts could not be loaded: {error}</div>}
      <div className="dashboard-chart-grid">
        <ChartPanel title="Monthly Purchase vs Sale" loading={loading}>
          <MonthlyPurchaseSaleChart purchases={data.purchases} sales={data.sales} />
        </ChartPanel>
        <ChartPanel title="Stock by Product" loading={loading}>
          <StockByProductChart rows={data.stock} />
        </ChartPanel>
        <ChartPanel title="Godown Stock" loading={loading}>
          <GodownStockChart rows={data.stock} />
        </ChartPanel>
      </div>
    </>
  );
}