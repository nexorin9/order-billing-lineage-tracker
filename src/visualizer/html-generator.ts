/**
 * HTML可视化生成器 - 将血缘图谱生成为可交互的HTML报告
 */
import { Graph } from '../graph/graph';
import { Node, NodeType } from '../graph/node';
import { Edge, EdgeType } from '../graph/edge';
import { Anomaly, AnomalyType } from '../anomaly/rules';

export interface VisualizationOptions {
  title?: string;
  width?: number;
  height?: number;
  showLabels?: boolean;
  highlightAnomalies?: boolean;
}

/**
 * HTML可视化生成器类
 */
export class HTMLGenerator {
  private options: Required<VisualizationOptions>;

  constructor(options: VisualizationOptions = {}) {
    this.options = {
      title: options.title || '医嘱-计费-病案血缘图谱',
      width: options.width || 1200,
      height: options.height || 800,
      showLabels: options.showLabels !== false,
      highlightAnomalies: options.highlightAnomalies !== false
    };
  }

  /**
   * 生成完整的HTML报告
   */
  generateReport(graph: Graph, anomalies: Anomaly[]): string {
    const stats = graph.getStats();
    const anomalyStats = this.calculateAnomalyStats(anomalies);

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.options.title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Microsoft YaHei', sans-serif;
      background: #f5f7fa;
      color: #333;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 12px;
      margin-bottom: 20px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .header h1 { font-size: 28px; margin-bottom: 10px; }
    .header p { opacity: 0.9; font-size: 14px; }
    .stats-panel {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin-bottom: 20px;
    }
    .stat-card {
      background: white;
      padding: 20px;
      border-radius: 10px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
      border-left: 4px solid #667eea;
    }
    .stat-card.orders { border-left-color: #4299e1; }
    .stat-card.billings { border-left-color: #48bb78; }
    .stat-card.records { border-left-color: #ed8936; }
    .stat-card.anomalies { border-left-color: #f56565; }
    .stat-card h3 { font-size: 12px; color: #718096; text-transform: uppercase; margin-bottom: 8px; }
    .stat-card .value { font-size: 32px; font-weight: bold; color: #2d3748; }
    .stat-card .sub { font-size: 12px; color: #a0aec0; margin-top: 4px; }
    .anomaly-summary {
      background: white;
      padding: 20px;
      border-radius: 10px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
    .anomaly-summary h2 {
      font-size: 18px;
      margin-bottom: 15px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .anomaly-badge {
      background: #f56565;
      color: white;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 14px;
    }
    .anomaly-list {
      display: grid;
      gap: 10px;
    }
    .anomaly-item {
      padding: 15px;
      border-radius: 8px;
      border-left: 4px solid;
      background: #fff5f5;
    }
    .anomaly-item.high { border-color: #f56565; }
    .anomaly-item.medium { border-color: #ed8936; background: #fffaf0; }
    .anomaly-item.low { border-color: #ecc94b; background: #fffff0; }
    .anomaly-item .type {
      font-weight: bold;
      font-size: 14px;
      margin-bottom: 5px;
    }
    .anomaly-item .desc { font-size: 13px; color: #4a5568; }
    .anomaly-item .node-id {
      font-family: monospace;
      font-size: 12px;
      color: #718096;
      margin-top: 5px;
    }
    .graph-container {
      background: white;
      border-radius: 10px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
      padding: 20px;
      margin-bottom: 20px;
      overflow: auto;
    }
    .graph-container h2 { font-size: 18px; margin-bottom: 15px; }
    .svg-wrapper {
      width: 100%;
      overflow-x: auto;
    }
    .legend {
      display: flex;
      gap: 20px;
      margin-bottom: 15px;
      flex-wrap: wrap;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .legend-circle {
      width: 16px;
      height: 16px;
      border-radius: 50%;
    }
    .legend-line {
      width: 30px;
      height: 3px;
      border-radius: 2px;
    }
    .controls {
      background: white;
      padding: 15px;
      border-radius: 10px;
      margin-bottom: 20px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }
    .controls button {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
    }
    .controls button:hover { transform: translateY(-1px); }
    .btn-primary { background: #667eea; color: white; }
    .btn-secondary { background: #e2e8f0; color: #4a5568; }
    .btn-danger { background: #f56565; color: white; }
    .node-info {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 30px;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      max-width: 500px;
      width: 90%;
      z-index: 1000;
      display: none;
    }
    .node-info.active { display: block; }
    .node-info h3 { margin-bottom: 15px; color: #2d3748; }
    .node-info .close {
      position: absolute;
      top: 15px;
      right: 15px;
      cursor: pointer;
      font-size: 24px;
      color: #a0aec0;
    }
    .overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 999;
      display: none;
    }
    .overlay.active { display: block; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    th { background: #f7fafc; font-weight: 600; color: #4a5568; font-size: 13px; }
    td { font-size: 14px; }
    .severity-high { color: #f56565; font-weight: bold; }
    .severity-medium { color: #ed8936; font-weight: bold; }
    .severity-low { color: #d69e2e; font-weight: bold; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${this.options.title}</h1>
    <p>医嘱-计费-病案三向数据血缘追溯系统 | 生成时间: ${new Date().toLocaleString('zh-CN')}</p>
  </div>

  <div class="stats-panel">
    <div class="stat-card orders">
      <h3>医嘱节点</h3>
      <div class="value">${stats.nodeTypeCounts.order}</div>
      <div class="sub">条医嘱记录</div>
    </div>
    <div class="stat-card billings">
      <h3>计费节点</h3>
      <div class="value">${stats.nodeTypeCounts.billing}</div>
      <div class="sub">条计费记录</div>
    </div>
    <div class="stat-card records">
      <h3>病案节点</h3>
      <div class="value">${stats.nodeTypeCounts.medical_record}</div>
      <div class="sub">条病案记录</div>
    </div>
    <div class="stat-card anomalies">
      <h3>断点异常</h3>
      <div class="value">${anomalies.length}</div>
      <div class="sub">个可疑节点/边</div>
    </div>
  </div>

  ${anomalies.length > 0 ? `
  <div class="anomaly-summary">
    <h2>断点检测报告 <span class="anomaly-badge">${anomalies.length} 个异常</span></h2>
    <div class="anomaly-list">
      ${anomalies.slice(0, 10).map(a => `
        <div class="anomaly-item ${a.severity}">
          <div class="type">${this.getAnomalyTypeName(a.type)}</div>
          <div class="desc">${a.description}</div>
          ${a.nodeId ? `<div class="node-id">节点ID: ${a.nodeId}</div>` : ''}
          ${a.edgeKey ? `<div class="node-id">边: ${a.edgeKey}</div>` : ''}
        </div>
      `).join('')}
      ${anomalies.length > 10 ? `<p style="color:#718096;padding:10px;">... 还有 ${anomalies.length - 10} 个异常</p>` : ''}
    </div>
  </div>
  ` : ''}

  <div class="controls">
    <button class="btn-secondary" onclick="resetZoom()">重置视图</button>
    <button class="btn-secondary" onclick="fitGraph()">适应窗口</button>
    <button class="btn-primary" onclick="exportSVG()">导出SVG</button>
  </div>

  <div class="graph-container">
    <h2>血缘图谱可视化</h2>
    <div class="legend">
      <div class="legend-item">
        <div class="legend-circle" style="background:#4299e1;"></div>
        <span>医嘱节点</span>
      </div>
      <div class="legend-item">
        <div class="legend-circle" style="background:#48bb78;"></div>
        <span>计费节点</span>
      </div>
      <div class="legend-item">
        <div class="legend-circle" style="background:#ed8936;"></div>
        <span>病案节点</span>
      </div>
      <div class="legend-item">
        <div class="legend-line" style="background:#2d3748;"></div>
        <span>正常边</span>
      </div>
      <div class="legend-item">
        <div class="legend-line" style="background:#f56565; border-style: dashed;"></div>
        <span>断点边</span>
      </div>
    </div>
    <div class="svg-wrapper">
      <svg id="graph-svg" viewBox="0 0 ${this.options.width} ${this.options.height}" style="width:100%;min-height:600px;">
        ${this.generateGraphSVG(graph, anomalies)}
      </svg>
    </div>
  </div>

  ${anomalies.length > 0 ? `
  <div class="graph-container">
    <h2>异常详情表格</h2>
    <table>
      <thead>
        <tr>
          <th>严重程度</th>
          <th>异常类型</th>
          <th>描述</th>
          <th>节点/边ID</th>
        </tr>
      </thead>
      <tbody>
        ${anomalies.map(a => `
          <tr>
            <td class="severity-${a.severity}">${a.severity.toUpperCase()}</td>
            <td>${this.getAnomalyTypeName(a.type)}</td>
            <td>${a.description}</td>
            <td>${a.nodeId || a.edgeKey || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  <div class="overlay" id="overlay" onclick="closeNodeInfo()"></div>
  <div class="node-info" id="node-info">
    <span class="close" onclick="closeNodeInfo()">&times;</span>
    <h3 id="node-info-title">节点详情</h3>
    <div id="node-info-content"></div>
  </div>

  <script>
    let scale = 1;
    let translateX = 0;
    let translateY = 0;

    function resetZoom() {
      scale = 1;
      translateX = 0;
      translateY = 0;
      updateTransform();
    }

    function fitGraph() {
      const svg = document.getElementById('graph-svg');
      const bbox = svg.getBBox();
      const vWidth = svg.viewBox.baseVal.width;
      const vHeight = svg.viewBox.baseVal.height;
      scale = Math.min(vWidth / bbox.width, vHeight / bbox.height) * 0.8;
      translateX = (vWidth - bbox.width * scale) / 2 - bbox.x * scale;
      translateY = (vHeight - bbox.height * scale) / 2 - bbox.y * scale;
      updateTransform();
    }

    function updateTransform() {
      const svg = document.getElementById('graph-svg');
      svg.style.transform = \`translate(\${translateX}px, \${translateY}px) scale(\${scale})\`;
    }

    function exportSVG() {
      const svg = document.getElementById('graph-svg');
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lineage-graph.svg';
      a.click();
      URL.revokeObjectURL(url);
    }

    function showNodeInfo(nodeId, type, data) {
      const content = document.getElementById('node-info-content');
      let html = '<dl style="display:grid;grid-template-columns:auto 1fr;gap:10px;">';
      for (const [key, value] of Object.entries(data)) {
        html += \`<dt style="color:#718096;font-weight:500;">\${key}</dt><dd style="color:#2d3748;">\${value}</dd>\`;
      }
      html += '</dl>';
      content.innerHTML = html;
      document.getElementById('node-info-title').textContent = type + ': ' + nodeId;
      document.getElementById('node-info').classList.add('active');
      document.getElementById('overlay').classList.add('active');
    }

    function closeNodeInfo() {
      document.getElementById('node-info').classList.remove('active');
      document.getElementById('overlay').classList.remove('active');
    }

    // Mouse wheel zoom
    document.getElementById('graph-svg').addEventListener('wheel', function(e) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      scale *= delta;
      scale = Math.max(0.1, Math.min(5, scale));
      updateTransform();
    });
  </script>
</body>
</html>`;
  }

  /**
   * 生成图谱SVG内容
   */
  generateGraphSVG(graph: Graph, anomalies: Anomaly[]): string {
    const nodes = graph.getAllNodes();
    const edges = graph.getAllEdges();
    const anomalyNodeIds = new Set(anomalies.filter(a => a.nodeId).map(a => a.nodeId!));
    const anomalyEdges = new Set(anomalies.filter(a => a.edgeKey).map(a => a.edgeKey!));

    // 计算节点位置（分层布局）
    const positions = this.calculateLayout(nodes, edges);

    // 生成节点SVG
    const nodesSVG = nodes.map(node => {
      const pos = positions.get(node.id)!;
      const color = this.getNodeColor(node.type);
      const isAnomaly = anomalyNodeIds.has(node.id);
      const stroke = isAnomaly ? '#f56565' : '#fff';
      const strokeWidth = isAnomaly ? 3 : 1;

      return `
        <g class="node" transform="translate(${pos.x}, ${pos.y})"
           onclick="showNodeInfo('${node.id}', '${node.type}', ${JSON.stringify(node.data).replace(/'/g, "\\'")})"
           style="cursor:pointer;">
          <circle r="25" fill="${color}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="0.9"/>
          <text text-anchor="middle" dy="4" fill="white" font-size="12" font-weight="bold">${this.getNodeInitial(node.type)}</text>
          ${this.options.showLabels ? `<text y="40" text-anchor="middle" font-size="11" fill="#4a5568">${node.id.substring(0, 12)}</text>` : ''}
        </g>
      `;
    }).join('');

    // 生成边SVG
    const edgesSVG = edges.map(edge => {
      const sourcePos = positions.get(edge.sourceId);
      const targetPos = positions.get(edge.targetId);
      if (!sourcePos || !targetPos) return '';

      const isAnomaly = anomalyEdges.has(`${edge.sourceId}->${edge.targetId}`);
      const color = isAnomaly ? '#f56565' : '#2d3748';
      const dashArray = isAnomaly ? '8,4' : 'none';
      const strokeWidth = isAnomaly ? 2 : 1;

      // 计算边的起点和终点（考虑节点半径）
      const dx = targetPos.x - sourcePos.x;
      const dy = targetPos.y - sourcePos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const startX = sourcePos.x + (dx / dist) * 25;
      const startY = sourcePos.y + (dy / dist) * 25;
      const endX = targetPos.x - (dx / dist) * 25;
      const endY = targetPos.y - (dy / dist) * 25;

      // 计算箭头角度
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;

      return `
        <g class="edge">
          <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"
                stroke="${color}" stroke-width="${strokeWidth}" stroke-dasharray="${dashArray}"
                marker-end="url(#arrow-${isAnomaly ? 'anomaly' : 'normal'})"/>
        </g>
      `;
    }).join('');

    // 生成箭头标记
    const arrowDefs = `
      <defs>
        <marker id="arrow-normal" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L0,6 L9,3 z" fill="#2d3748"/>
        </marker>
        <marker id="arrow-anomaly" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L0,6 L9,3 z" fill="#f56565"/>
        </marker>
      </defs>
    `;

    return arrowDefs + edgesSVG + nodesSVG;
  }

  /**
   * 计算节点布局位置
   */
  private calculateLayout(nodes: Node[], edges: Edge[]): Map<string, { x: number; y: number }> {
    const positions = new Map<string, { x: number; y: number }>();

    // 按类型分层
    const orderNodes = nodes.filter(n => n.type === 'order');
    const billingNodes = nodes.filter(n => n.type === 'billing');
    const recordNodes = nodes.filter(n => n.type === 'medical_record');

    const centerX = this.options.width / 2;
    const layerGap = 200;

    // 医嘱层（左）
    orderNodes.forEach((node, i) => {
      const y = 100 + i * (this.options.height - 200) / Math.max(orderNodes.length - 1, 1);
      positions.set(node.id, { x: centerX - layerGap, y });
    });

    // 计费层（中）
    billingNodes.forEach((node, i) => {
      const y = 100 + i * (this.options.height - 200) / Math.max(billingNodes.length - 1, 1);
      positions.set(node.id, { x: centerX, y });
    });

    // 病案层（右）
    recordNodes.forEach((node, i) => {
      const y = 100 + i * (this.options.height - 200) / Math.max(recordNodes.length - 1, 1);
      positions.set(node.id, { x: centerX + layerGap, y });
    });

    return positions;
  }

  /**
   * 获取节点颜色
   */
  private getNodeColor(type: NodeType): string {
    switch (type) {
      case 'order': return '#4299e1';
      case 'billing': return '#48bb78';
      case 'medical_record': return '#ed8936';
      default: return '#718096';
    }
  }

  /**
   * 获取节点首字母
   */
  private getNodeInitial(type: NodeType): string {
    switch (type) {
      case 'order': return 'O';
      case 'billing': return 'B';
      case 'medical_record': return 'R';
      default: return '?';
    }
  }

  /**
   * 获取异常类型中文名
   */
  private getAnomalyTypeName(type: AnomalyType): string {
    const names: Record<AnomalyType, string> = {
      [AnomalyType.OrphanBilling]: '无对应医嘱的计费',
      [AnomalyType.OrphanRecord]: '无关联计费的病案',
      [AnomalyType.TimeReversal]: '时间矛盾',
      [AnomalyType.MissingLink]: '边缺失',
      [AnomalyType.SuspiciousEdge]: '可疑边'
    };
    return names[type] || type;
  }

  /**
   * 计算异常统计
   */
  private calculateAnomalyStats(anomalies: Anomaly[]): Record<string, number> {
    const stats: Record<string, number> = {};
    for (const a of anomalies) {
      stats[a.type] = (stats[a.type] || 0) + 1;
    }
    return stats;
  }

  /**
   * 生成异常详情表格HTML
   */
  generateAnomalyTable(anomalies: Anomaly[]): string {
    if (anomalies.length === 0) {
      return '<p style="padding:20px;text-align:center;color:#718096;">未检测到断点异常</p>';
    }

    return `
      <table>
        <thead>
          <tr>
            <th>严重程度</th>
            <th>异常类型</th>
            <th>描述</th>
            <th>节点/边ID</th>
          </tr>
        </thead>
        <tbody>
          ${anomalies.map(a => `
            <tr>
              <td class="severity-${a.severity}">${a.severity.toUpperCase()}</td>
              <td>${this.getAnomalyTypeName(a.type)}</td>
              <td>${a.description}</td>
              <td>${a.nodeId || a.edgeKey || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  /**
   * 生成时间轴视图HTML（预留扩展）
   */
  generateTimelineView(graph: Graph, anomalies: Anomaly[]): string {
    // 时间轴视图实现
    return '<p style="padding:20px;color:#718096;">时间轴视图开发中</p>';
  }

  /**
   * 生成统计面板HTML
   */
  generateStatsPanel(graph: Graph, anomalies: Anomaly[]): string {
    const stats = graph.getStats();
    return `
      <div class="stats-panel">
        <div class="stat-card orders">
          <h3>医嘱节点</h3>
          <div class="value">${stats.nodeTypeCounts.order}</div>
        </div>
        <div class="stat-card billings">
          <h3>计费节点</h3>
          <div class="value">${stats.nodeTypeCounts.billing}</div>
        </div>
        <div class="stat-card records">
          <h3>病案节点</h3>
          <div class="value">${stats.nodeTypeCounts.medical_record}</div>
        </div>
        <div class="stat-card anomalies">
          <h3>断点异常</h3>
          <div class="value">${anomalies.length}</div>
        </div>
      </div>
    `;
  }
}