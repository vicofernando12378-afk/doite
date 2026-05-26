import React, { useState, useEffect, useRef } from 'react';
import './AdminDashboard.css';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, updateDoc, doc, setDoc } from 'firebase/firestore';
import type { Product } from './Catalogo';

interface Order {
  id: string;
  items: any[];
  total: number;
  customer: {
    nombre: string;
    dni: string;
    telefono: string;
    direccion: string;
    referencia: string;
    departamento: string;
    metodoPago: string;
  };
  status: 'Pestaña' | 'Asignado' | 'Entregado' | 'Anulado' | 'Devuelto';
  createdAt: any;
  deliveryAssignedTo?: string;
  invoiceType?: 'SIN SUNAT' | 'CON SUNAT';
}

interface AdminDashboardProps {
  products: Product[];
  onLogout: () => void;
  onGoToHome: (e?: React.MouseEvent) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ products, onLogout, onGoToHome }) => {
  const [activeTab, setActiveTab] = useState('PANEL');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<Order | null>(null);
  const [invoiceMode, setInvoiceMode] = useState<'SIN SUNAT' | 'CON SUNAT'>('SIN SUNAT');
  const prevOrdersLength = useRef(0);
  
  // New Inventory State
  const [isUpdatingExisting, setIsUpdatingExisting] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [inventoryProduct, setInventoryProduct] = useState<Partial<Product>>({
    code: '',
    name: '',
    stock: 0,
    purchasePrice: 0,
    clubPrice: 0,
    regularPrice: 0,
    category: 'Casual',
    image: '',
    technology: '',
    description: ''
  });

  const getDailySales = () => {
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(dateStr => {
      const dayOrders = orders.filter(o => 
        o.status !== 'Anulado' && 
        o.status !== 'Devuelto' && 
        o.createdAt?.toDate().toISOString().split('T')[0] === dateStr
      );

      const dayTotal = dayOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      
      const dayCost = dayOrders.reduce((sum, o) => {
        const orderCost = o.items.reduce((itemSum, item) => {
          const product = products.find(p => p.id.toString() === item.id.toString());
          return itemSum + ((Number(item.quantity) || 0) * (Number(product?.purchasePrice || 0)));
        }, 0);
        return sum + orderCost;
      }, 0);
      
      const label = new Date(dateStr).toLocaleDateString('es-PE', { weekday: 'short' });
      return { 
        date: dateStr, 
        total: dayTotal, 
        cost: dayCost, 
        label: label.toUpperCase(),
        formattedTotal: dayTotal.toLocaleString('es-PE', { style: 'currency', currency: 'PEN' }),
        formattedCost: dayCost.toLocaleString('es-PE', { style: 'currency', currency: 'PEN' })
      };
    });
  };

  const getCategoryDistribution = () => {
    const categoryMap: { [key: string]: number } = {};
    let totalSales = 0;

    orders.filter(o => o.status !== 'Anulado' && o.status !== 'Devuelto').forEach(order => {
      order.items.forEach(item => {
        const product = products.find(p => p.id.toString() === item.id.toString());
        const category = product?.category || 'Otros';
        const itemTotal = (Number(item.quantity) || 0) * (Number(item.price || item.clubPrice || 0));
        
        categoryMap[category] = (categoryMap[category] || 0) + itemTotal;
        totalSales += itemTotal;
      });
    });

    return Object.entries(categoryMap).map(([name, value], index) => ({
      name,
      value,
      percentage: totalSales > 0 ? (value / totalSales) * 100 : 0,
      color: [
        '#FF00D4', // Magenta Neón
        '#00F2FF', // Cian Eléctrico
        '#7000FF', // Púrpura Profundo
        '#FFD700', // Oro Brillante
        '#39FF14', // Verde Neón
        '#FF4D00', // Naranja Fuego
        '#007BFF'  // Azul Real
      ][index % 7]
    })).sort((a, b) => b.value - a.value);
  };

  const getTopProducts = () => {
    const salesMap: { [key: string]: { name: string, qty: number, total: number } } = {};
    orders.filter(o => o.status !== 'Anulado' && o.status !== 'Devuelto').forEach(order => {
      order.items.forEach(item => {
        if (!salesMap[item.id]) {
          salesMap[item.id] = { name: item.name, qty: 0, total: 0 };
        }
        const qty = Number(item.quantity) || 0;
        const price = Number(item.price || item.clubPrice || 0);
        salesMap[item.id].qty += qty;
        salesMap[item.id].total += (qty * price);
      });
    });

    return Object.values(salesMap)
      .filter(p => !isNaN(p.total))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 4);
  };

  useEffect(() => {
    const q = query(collection(db, 'doite_orders'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      
      // Real-time alarm for new orders
      if (prevOrdersLength.current > 0 && fetchedOrders.length > prevOrdersLength.current) {
        const latestOrder = fetchedOrders[0];
        if (latestOrder.status === 'Pestaña') {
          setNewOrderAlert(true);
          playNotificationSound();
        }
      }
      
      prevOrdersLength.current = fetchedOrders.length;
      setOrders(fetchedOrders);
    });
    return () => unsub();
  }, []);

  const playNotificationSound = () => {
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play();
    } catch (e) {
      console.log('Audio play blocked by browser');
    }
  };

  const assignDelivery = async (orderId: string) => {
    const deliveryPerson = prompt('Ingrese el nombre del repartidor para este pedido:');
    if (deliveryPerson) {
      await updateDoc(doc(db, 'doite_orders', orderId), {
        status: 'Asignado',
        deliveryAssignedTo: deliveryPerson
      });
      alert(`✅ Pedido asignado a: ${deliveryPerson}`);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const confirmMsg = `¿Está seguro de cambiar el estado a ${newStatus}?`;
    if (!window.confirm(confirmMsg)) return;

    await updateDoc(doc(db, 'doite_orders', orderId), { status: newStatus });
    
    if (newStatus === 'Anulado' || newStatus === 'Devuelto') {
      const order = orders.find(o => o.id === orderId);
      if (order) {
        for (const item of order.items) {
          const prodRef = doc(db, 'doite_products', item.id.toString());
          const currentProd = products.find(p => p.id.toString() === item.id.toString());
          if (currentProd) {
            await updateDoc(prodRef, {
              stock: Number(currentProd.stock || 0) + Number(item.quantity),
              inStock: true
            });
          }
        }
      }
    }
    alert(`✅ Estado actualizado a: ${newStatus}`);
  };

  const handleProductSelect = (id: string) => {
    const prod = products.find(p => p.id.toString() === id);
    if (prod) {
      setSelectedProductId(id);
      setInventoryProduct({
        ...prod,
        stock: 0 // Reset stock input for adding to existing
      });
      setIsUpdatingExisting(true);
    } else {
      setIsUpdatingExisting(false);
      setInventoryProduct({
        code: '', name: '', stock: 0, purchasePrice: 0, clubPrice: 0, regularPrice: 0, 
        category: 'Casual', image: '', technology: '', description: ''
      });
    }
  };

  const addProductToInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isUpdatingExisting && selectedProductId) {
        const prodRef = doc(db, 'doite_products', selectedProductId);
        const originalProd = products.find(p => p.id.toString() === selectedProductId);
        const newStock = Number(originalProd?.stock || 0) + Number(inventoryProduct.stock || 0);
        
        await updateDoc(prodRef, {
          ...inventoryProduct,
          stock: newStock,
          inStock: newStock > 0
        });
        alert('✅ Stock actualizado exitosamente.');
      } else {
        const id = Date.now().toString();
        // Auto-calculate regular price if not provided (15% margin)
        const finalProduct = {
          ...inventoryProduct,
          regularPrice: inventoryProduct.regularPrice || (Number(inventoryProduct.clubPrice) * 1.15),
          stock: Number(inventoryProduct.stock),
          clubPrice: Number(inventoryProduct.clubPrice),
          purchasePrice: Number(inventoryProduct.purchasePrice)
        };

        await setDoc(doc(db, 'doite_products', id), {
          ...finalProduct,
          id: parseInt(id),
          inStock: (inventoryProduct.stock || 0) > 0,
          shipsToday: true
        });
        alert('✅ Nuevo producto registrado en el sistema.');
      }
      
      // Reset form
      setInventoryProduct({
        code: '', name: '', stock: 0, purchasePrice: 0, clubPrice: 0, regularPrice: 0, 
        category: 'Casual', image: '', technology: '', description: ''
      });
      setIsUpdatingExisting(false);
      setSelectedProductId('');
    } catch (error) {
      console.error("Error updating inventory:", error);
      alert('❌ Error al procesar el inventario.');
    }
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-nav">
        <div className="nav-brand">
          <span className="brand-dot"></span>
          <h2>DOITE ADMIN</h2>
        </div>

        <button className="mobile-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          <div className={`hamburger ${isMobileMenuOpen ? 'open' : ''}`}>
            <span></span><span></span><span></span>
          </div>
        </button>

        <div className={`nav-main ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
          <button 
            className="btn-inicio-nav" 
            onClick={(e) => {
              setIsMobileMenuOpen(false);
              onGoToHome(e);
            }}
          >
            🏠 INICIO
          </button>
          {['PANEL', 'VENTAS', 'INVENTARIO', 'ANULACION', 'DEVOLUCION', 'MANTENIMIENTO'].map(tab => (
            <button 
              key={tab} 
              className={activeTab === tab ? 'active' : ''} 
              onClick={() => {
                setActiveTab(tab);
                setIsMobileMenuOpen(false);
                if (tab === 'VENTAS') setNewOrderAlert(false);
              }}
            >
              {tab === 'INVENTARIO' ? '📦 INVENTARIO (INGRESO)' : tab}
            </button>
          ))}
          <button className="btn-logout" onClick={() => { setIsMobileMenuOpen(false); onLogout(); }}>🚪 CERRAR SESIÓN</button>
        </div>
        
        {newOrderAlert && (
          <div className="alarm-led-container" onClick={() => { setActiveTab('VENTAS'); setNewOrderAlert(false); }}>
            <div className="alarm-led pulse"></div>
            <span className="alarm-text">¡NUEVO PEDIDO!</span>
          </div>
        )}
      </header>

      <div className="admin-content">
        {activeTab === 'PANEL' && (
          <div className="dashboard-panel">
            <div className="dashboard-header">
              <h1>Panel de Control</h1>
              <p>Resumen general de operaciones Doite USA Elite.</p>
            </div>
            
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-icon inventory">💰</div>
                <div className="metric-data">
                  <span className="metric-label">Valor Venta (Inventario)</span>
                  <h3 className="metric-value">S/{products.reduce((acc, p) => acc + (Number(p.stock || 0) * Number(p.clubPrice || 0)), 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-icon cost">📉</div>
                <div className="metric-data">
                  <span className="metric-label">Valor Compra (Inversión)</span>
                  <h3 className="metric-value">S/{products.reduce((acc, p) => acc + (Number(p.stock || 0) * Number(p.purchasePrice || 0)), 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>
              
              <div className="metric-card">
                <div className="metric-icon profit">💎</div>
                <div className="metric-data">
                  <span className="metric-label">Utilidad Proyectada</span>
                  <h3 className="metric-value">S/{products.reduce((acc, p) => acc + (Number(p.stock || 0) * (Number(p.clubPrice || 0) - Number(p.purchasePrice || 0))), 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>
              
              <div className="metric-card">
                <div className="metric-icon sales">📈</div>
                <div className="metric-data">
                  <span className="metric-label">Ventas (30 días)</span>
                  <h3 className="metric-value">S/{orders.filter(o => {
                    if (o.status === 'Anulado' || o.status === 'Devuelto') return false;
                    const date = o.createdAt?.toDate();
                    if (!date) return false;
                    const thirtyDaysAgo = new Date();
                    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                    return date > thirtyDaysAgo;
                  }).reduce((acc, o) => acc + (Number(o.total) || 0), 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>
            </div>

            <div className="dashboard-charts">
              <div className="chart-container sales-trend">
                <div className="chart-header">
                  <h3>Tendencia de Ventas (7D)</h3>
                  <span className="chart-subtitle">Resumen de ingresos diarios</span>
                </div>
                <div className="visual-chart-svg">
                  <svg viewBox="0 0 700 220" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00f2ff" stopOpacity="0.8" />
                        <stop offset="50%" stopColor="#00f2ff" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#00f2ff" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ff00d4" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#ff00d4" stopOpacity="0" />
                      </linearGradient>
                      <filter id="glow-sales" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="8" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                      </filter>
                      <filter id="glow-cost" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="5" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                      </filter>
                    </defs>
                    
                    {/* Grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map(v => (
                      <line key={v} x1="0" y1={180 * v} x2="700" y2={180 * v} stroke="#f1f5f9" strokeWidth="1" />
                    ))}

                    {(() => {
                      const data = getDailySales();
                      const maxVal = Math.max(...data.map(d => Math.max(d.total, d.cost)), 100);
                      
                      const salesPoints = data.map((d, i) => ({
                        x: (i / (data.length - 1)) * 700,
                        y: 180 - (d.total / maxVal) * 160
                      }));

                      const costPoints = data.map((d, i) => ({
                        x: (i / (data.length - 1)) * 700,
                        y: 180 - (d.cost / maxVal) * 160
                      }));

                      const getPath = (pts: any[]) => pts.reduce((acc, p, i, a) => {
                        if (i === 0) return `M ${p.x},${p.y}`;
                        const prev = a[i - 1];
                        const cp1x = prev.x + (p.x - prev.x) / 3;
                        const cp2x = prev.x + (2 * (p.x - prev.x)) / 3;
                        return `${acc} C ${cp1x},${prev.y} ${cp2x},${p.y} ${p.x},${p.y}`;
                      }, '');

                      const salesPath = getPath(salesPoints);
                      const costPath = getPath(costPoints);
                      
                      const salesArea = `${salesPath} L ${salesPoints[salesPoints.length-1].x},200 L ${salesPoints[0].x},200 Z`;
                      const costArea = `${costPath} L ${costPoints[costPoints.length-1].x},200 L ${costPoints[0].x},200 Z`;

                      return (
                        <>
                          {/* Cost Area & Line */}
                          <path d={costArea} fill="url(#costGradient)" />
                          <path d={costPath} fill="none" stroke="#ff007c" strokeWidth="3" strokeLinecap="round" strokeDasharray="10,5" filter="url(#glow-cost)" opacity="0.9" />
                          
                          {/* Sales Area & Line */}
                          <path d={salesArea} fill="url(#salesGradient)" />
                          <path d={salesPath} fill="none" stroke="#00d4ff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" filter="url(#glow-sales)" />
                          
                          {/* Points and Values */}
                          {salesPoints.map((p, i) => (
                            <g key={`s-${i}`} className="chart-point-group sales">
                              <circle cx={p.x} cy={p.y} r="6" fill="#fff" stroke="#10b981" strokeWidth="3" />
                              <rect x={p.x - 40} y={p.y - 35} width="80" height="20" rx="4" fill="rgba(15, 23, 42, 0.9)" className="point-bg" />
                              <text x={p.x} y={p.y - 21} textAnchor="middle" fontSize="10" fill="white" fontWeight="700" className="point-value-text">{data[i].formattedTotal}</text>
                              <text x={p.x} y={210} textAnchor="middle" fontSize="10" fontWeight="800" fill="#94a3b8" className="point-label">{data[i].label}</text>
                            </g>
                          ))}

                          {/* Cost Points (Subtle) */}
                          {costPoints.map((p, i) => (
                            <circle key={`c-${i}`} cx={p.x} cy={p.y} r="3" fill="#fff" stroke="#f43f5e" strokeWidth="2" opacity="0.6" />
                          ))}
                          
                          <g className="chart-legend-inline">
                            <rect x="10" y="10" width="14" height="14" fill="#00f2ff" rx="4" />
                            <text x="32" y="22" fontSize="12" fontWeight="900" fill="#0f172a">INGRESOS (PEN)</text>
                            <rect x="160" y="10" width="14" height="14" fill="#ff00d4" rx="4" />
                            <text x="182" y="22" fontSize="12" fontWeight="900" fill="#0f172a">INVERSIÓN (COSTO)</text>
                          </g>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              <div className="chart-container category-pie">
                <div className="chart-header">
                  <h3>Distribución por Categoría</h3>
                  <span className="chart-subtitle">Participación en ventas (%)</span>
                </div>
                <div className="pie-chart-content">
                  <div className="pie-visual">
                    <svg viewBox="-1.2 -1.2 2.4 2.4">
                      <defs>
                        {getCategoryDistribution().map((item, i) => (
                          <linearGradient key={`grad-${i}`} id={`grad-${i}`} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor={item.color} />
                            <stop offset="100%" stopColor={item.color} stopOpacity="0.6" />
                          </linearGradient>
                        ))}
                        <filter id="pie-glow">
                          <feGaussianBlur stdDeviation="0.05" result="blur" />
                          <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                      </defs>
                      {(() => {
                        const data = getCategoryDistribution();
                        let cumulativePercent = 0;
                        
                        return (
                          <>
                            {data.map((item, i) => {
                              const startX = Math.cos(2 * Math.PI * cumulativePercent);
                              const startY = Math.sin(2 * Math.PI * cumulativePercent);
                              cumulativePercent += item.percentage / 100;
                              const endX = Math.cos(2 * Math.PI * cumulativePercent);
                              const endY = Math.sin(2 * Math.PI * cumulativePercent);
                              const largeArcFlag = item.percentage > 50 ? 1 : 0;
                              const pathData = `M ${startX} ${startY} A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY} L 0 0`;
                              return <path key={i} d={pathData} fill={`url(#grad-${i})`} stroke="#fff" strokeWidth="0.02" className="donut-segment" filter="url(#pie-glow)" />;
                            })}
                          </>
                        );
                      })()}
                      <circle cx="0" cy="0" r="0.78" fill="#fff" />
                      <g transform="translate(0, -0.05)">
                        <text textAnchor="middle" fontSize="0.22" fontWeight="900" fill="#1e293b">TOP</text>
                        <text y="0.22" textAnchor="middle" fontSize="0.16" fontWeight="700" fill="#94a3b8">VENTAS</text>
                        <text y="0.45" textAnchor="middle" fontSize="0.14" fontWeight="800" fill="#4f46e5">
                          {getCategoryDistribution().length} CAT
                        </text>
                      </g>
                    </svg>
                  </div>
                  <div className="pie-legend">
                    {getCategoryDistribution().map((item, i) => (
                      <div key={i} className="legend-item">
                        <div className="dot" style={{ backgroundColor: item.color }}></div>
                        <span className="name">{item.name}</span>
                        <span className="percent">{item.percentage.toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="dashboard-bottom-grid">
              <div className="top-products-container">
                <div className="chart-header">
                  <h3>Productos Más Vendidos</h3>
                  <span className="chart-subtitle">Ranking de rotación de stock</span>
                </div>
                <div className="top-products-list">
                  {getTopProducts().map((p, i) => (
                    <div key={i} className="top-product-item">
                      <span className="rank">#{i + 1}</span>
                      <div className="top-prod-info">
                        <strong>{p.name}</strong>
                        <span>{p.qty} unidades vendidas</span>
                      </div>
                      <span className="top-prod-total">S/{p.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="activity-container">
                <div className="chart-header">
                  <h3>Actividad Reciente</h3>
                  <span className="chart-subtitle">Últimos pedidos procesados</span>
                </div>
                <div className="activity-list">
                  {orders.slice(0, 5).map((order) => (
                    <div key={order.id} className="activity-item">
                      <div className={`status-dot ${order.status.toLowerCase()}`}></div>
                      <div className="activity-info">
                        <strong>{order.customer.nombre}</strong>
                        <p className="activity-products">
                          {order.items.map(it => it.name).join(', ')}
                        </p>
                        <span>S/{order.total.toLocaleString()}</span>
                      </div>
                      <div className="activity-meta">
                        <span className={`status-pill ${order.status.toLowerCase()}`}>{order.status}</span>
                        <small>{order.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'VENTAS' && (
          <div className="orders-section">
            <div className="section-header-row">
              <h2>Registro de Ventas en Tiempo Real</h2>
              <div className="order-stats">
                <span>Pendientes: {orders.filter(o => o.status === 'Pestaña').length}</span>
                <span>Asignados: {orders.filter(o => o.status === 'Asignado').length}</span>
              </div>
            </div>
            <div className="orders-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Fecha / ID</th>
                    <th>Cliente / Datos</th>
                    <th>Detalle Pedido</th>
                    <th>Total</th>
                    <th>Método</th>
                    <th>Estado / Repartidor</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id} className={`status-${order.status.toLowerCase()}`}>
                      <td>
                        <span className="order-date">{order.createdAt?.toDate().toLocaleDateString()}</span><br/>
                        <small className="order-id">#{order.id.slice(-6).toUpperCase()}</small>
                      </td>
                      <td>
                        <strong>{order.customer.nombre}</strong><br/>
                        <small>{order.customer.telefono}</small><br/>
                        <small className="order-address">{order.customer.direccion}</small>
                      </td>
                      <td>
                        {order.items.map(item => (
                          <div key={item.id} className="order-item-line">
                            {item.quantity}x {item.name}
                          </div>
                        ))}
                      </td>
                      <td><span className="order-total-price">S/{(Number(order.total) || 0).toFixed(2)}</span></td>
                      <td><span className="pago-tag">{order.customer.metodoPago}</span></td>
                      <td>
                        <span className={`badge-status status-${order.status.toLowerCase()}`}>{order.status}</span>
                        {order.deliveryAssignedTo && (
                          <div className="delivery-info">
                            🚀 {order.deliveryAssignedTo}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="action-buttons">
                          {order.status === 'Pestaña' && (
                            <button className="btn-action primary" onClick={() => assignDelivery(order.id)}>Asignar Repartidor</button>
                          )}
                          {order.status === 'Asignado' && (
                            <button className="btn-action success" onClick={() => handleStatusChange(order.id, 'Entregado')}>Marcar Entregado</button>
                          )}
                          <button className="btn-action invoice-btn" onClick={() => setSelectedOrderForInvoice(order)}>📄 Emitir Boleta</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'INVENTARIO' && (
          <div className="inventory-section">
            <div className="section-header">
              <h2>Ingreso de Mercadería al Sistema</h2>
              <p>Actualice el stock de productos existentes o registre nuevos ingresos.</p>
            </div>
            
            <div className="inventory-selector">
              <label>Seleccionar Producto para Actualizar Stock:</label>
              <select 
                value={selectedProductId} 
                onChange={(e) => handleProductSelect(e.target.value)}
                className="product-dropdown"
              >
                <option value="">-- NUEVO PRODUCTO --</option>
                {products.map(p => (
                  <option key={p.id} value={p.id.toString()}>{p.code} - {p.name} (Stock: {p.stock})</option>
                ))}
              </select>
            </div>

            <form className="admin-form inventory-form" onSubmit={addProductToInventory}>
              <div className="form-grid">
                <div className="input-group">
                  <label>Código SKU / Producto</label>
                  <input 
                    type="text" 
                    placeholder="Ej: DOITE-BOT-001" 
                    value={inventoryProduct.code} 
                    onChange={e => setInventoryProduct({...inventoryProduct, code: e.target.value})} 
                    required 
                  />
                </div>
                <div className="input-group">
                  <label>{isUpdatingExisting ? 'Cantidad a AGREGAR' : 'Stock Inicial'}</label>
                  <input 
                    type="number" 
                    placeholder="0" 
                    value={inventoryProduct.stock} 
                    onChange={e => setInventoryProduct({...inventoryProduct, stock: parseInt(e.target.value)})} 
                    required 
                  />
                </div>
                <div className="input-group full-width">
                  <label>Nombre del Producto</label>
                  <input 
                    type="text" 
                    placeholder="Ej: Bota Táctica Nano Elite" 
                    value={inventoryProduct.name} 
                    onChange={e => setInventoryProduct({...inventoryProduct, name: e.target.value})} 
                    required 
                  />
                </div>
                <div className="input-group">
                  <label>Precio de Compra (Costo Unit.)</label>
                  <div className="input-with-symbol">
                    <span>S/</span>
                    <input 
                      type="number" 
                      step="0.01" 
                      placeholder="0.00" 
                      value={inventoryProduct.purchasePrice} 
                      onChange={e => setInventoryProduct({...inventoryProduct, purchasePrice: parseFloat(e.target.value)})} 
                      required 
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Precio de Venta (P. Club)</label>
                  <div className="input-with-symbol">
                    <span>S/</span>
                    <input 
                      type="number" 
                      step="0.01" 
                      placeholder="0.00" 
                      value={inventoryProduct.clubPrice} 
                      onChange={e => {
                        const price = parseFloat(e.target.value);
                        setInventoryProduct({...inventoryProduct, clubPrice: price, regularPrice: price * 1.15});
                      }} 
                      required 
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Categoría</label>
                  <select value={inventoryProduct.category} onChange={e => setInventoryProduct({...inventoryProduct, category: e.target.value})}>
                    <option value="Seguridad">Seguridad</option>
                    <option value="Trekking">Trekking</option>
                    <option value="Senderismo">Senderismo</option>
                    <option value="Casual">Casual</option>
                  </select>
                </div>
                <div className="input-group">
                  <label>URL Imagen del Producto</label>
                  <input 
                    type="text" 
                    placeholder="https://images..." 
                    value={inventoryProduct.image} 
                    onChange={e => setInventoryProduct({...inventoryProduct, image: e.target.value})} 
                  />
                </div>
              </div>
              <button type="submit" className="btn-save-inventory">
                {isUpdatingExisting ? 'ACTUALIZAR STOCK EXISTENTE' : 'REGISTRAR NUEVO PRODUCTO'}
              </button>
              {isUpdatingExisting && (
                <button type="button" className="btn-cancel" onClick={() => handleProductSelect('')}>CANCELAR Y CREAR NUEVO</button>
              )}
            </form>

            <div className="inventory-summary-table">
              <h3>Stock Actual de Productos</h3>
              <table className="admin-table mini">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Nombre</th>
                    <th>Stock</th>
                    <th>Costo</th>
                    <th>Venta</th>
                    <th>Margen</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td>{p.code}</td>
                      <td>{p.name}</td>
                      <td><span className={`stock-level ${Number(p.stock) < 5 ? 'low' : ''}`}>{p.stock}</span></td>
                      <td>S/{Number(p.purchasePrice || 0).toFixed(2)}</td>
                      <td>S/{Number(p.clubPrice || 0).toFixed(2)}</td>
                      <td>
                        <span className="margin-tag">
                          {p.clubPrice && p.purchasePrice 
                            ? (((Number(p.clubPrice) - Number(p.purchasePrice)) / Number(p.clubPrice)) * 100).toFixed(0) 
                            : '0'}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(activeTab === 'ANULACION' || activeTab === 'DEVOLUCION') && (
          <div className="orders-section">
            <h2>Gestión de {activeTab}es</h2>
            <p>Seleccione un pedido para proceder con la {activeTab.toLowerCase()}. Esto restaurará el stock automáticamente.</p>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID Pedido</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acción Final</th>
                </tr>
              </thead>
              <tbody>
                {orders.filter(o => o.status !== 'Anulado' && o.status !== 'Devuelto').map(order => (
                  <tr key={order.id}>
                    <td>#{order.id.slice(-6).toUpperCase()}</td>
                    <td>{order.customer.nombre}</td>
                    <td>S/{(Number(order.total) || 0).toFixed(2)}</td>
                    <td><span className={`badge-status status-${order.status.toLowerCase()}`}>{order.status}</span></td>
                    <td>
                      <button 
                        className="btn-action danger" 
                        onClick={() => handleStatusChange(order.id, activeTab === 'ANULACION' ? 'Anulado' : 'Devuelto')}
                      >
                        Confirmar {activeTab}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'MANTENIMIENTO' && (
          <div className="maintenance-section">
            <h2>Mantenimiento del E-commerce</h2>
            <div className="maintenance-grid">
              <div className="maintenance-card">
                <h3>Estado del Inventario</h3>
                <div className="maintenance-stats">
                  <div className="stat"><span>Total SKUs:</span> <strong>{products.length}</strong></div>
                  <div className="stat"><span>Sin Stock:</span> <strong className="danger">{products.filter(p => Number(p.stock) <= 0).length}</strong></div>
                  <div className="stat"><span>Stock Bajo:</span> <strong className="warning">{products.filter(p => Number(p.stock) > 0 && Number(p.stock) < 5).length}</strong></div>
                </div>
              </div>
              <div className="maintenance-card">
                <h3>Conectividad</h3>
                <p>Base de Datos: <span className="status-online">En Línea</span></p>
                <p>Notificaciones: <span className="status-online">Activas</span></p>
                <button className="btn-light" onClick={() => alert('Caché del sistema optimizada')}>Optimizar Rendimiento</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE EMISIÓN DE COMPROBANTE */}
      {selectedOrderForInvoice && (
        <div className="invoice-modal-overlay">
          <div className="invoice-modal">
            <div className="invoice-selection-header no-print">
              <div className="selection-tabs">
                <button 
                  className={`tab-btn ${invoiceMode === 'SIN SUNAT' ? 'active' : ''}`}
                  onClick={() => setInvoiceMode('SIN SUNAT')}
                >
                  SIN SUNAT (INTERNO)
                </button>
                <button 
                  className={`tab-btn ${invoiceMode === 'CON SUNAT' ? 'active' : ''}`}
                  onClick={() => setInvoiceMode('CON SUNAT')}
                >
                  CON SUNAT (PRÓXIMAMENTE)
                </button>
              </div>
              <div className="action-btns">
                <button className="btn-print-main" onClick={() => window.print()}>🖨️ IMPRIMIR / PDF</button>
                <button className="btn-close-modal" onClick={() => setSelectedOrderForInvoice(null)}>CERRAR</button>
              </div>
            </div>
            
            {invoiceMode === 'SIN SUNAT' ? (
              <div id="printable-invoice" className="invoice-document premium-theme">
                <div className="invoice-header">
                  <div className="business-brand">
                    <img src="/assets/logo.png" alt="Doite Logo" className="invoice-logo" />
                    <h1 className="main-title">DOITE USA</h1>
                    <h2 className="sub-title">ELITE OUTWEAR & TACTICAL</h2>
                    <p className="business-details"><strong>DOITE PERU SAC</strong></p>
                    <p className="business-details">Av. Cayma 608, Arequipa, Perú</p>
                    <p className="business-details">WhatsApp Ventas: +51 991 598 812</p>
                  </div>
                  <div className="invoice-type-box">
                    <div className="type-inner">
                      <span className="doc-ruc">RUC: 20601234567</span>
                      <span className="doc-name">BOLETA DE VENTA</span>
                      <span className="doc-number">BV01 - {selectedOrderForInvoice.id.slice(-6).toUpperCase()}</span>
                    </div>
                  </div>
                </div>

                <div className="invoice-client-section">
                  <div className="info-grid">
                    <div className="info-item"><span>FECHA:</span> {selectedOrderForInvoice.createdAt?.toDate().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</div>
                    <div className="info-item"><span>HORA:</span> {selectedOrderForInvoice.createdAt?.toDate().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</div>
                    <div className="info-item"><span>CLIENTE:</span> <strong>{(selectedOrderForInvoice.customer.nombre || '').toUpperCase()}</strong></div>
                    <div className="info-item"><span>DNI/RUC:</span> {selectedOrderForInvoice.customer.dni}</div>
                    <div className="info-item"><span>DIRECCIÓN:</span> {(selectedOrderForInvoice.customer.direccion || '').toUpperCase()}</div>
                    <div className="info-item"><span>TELÉFONO:</span> {selectedOrderForInvoice.customer.telefono}</div>
                    <div className="info-item"><span>FORMA DE PAGO:</span> {selectedOrderForInvoice.customer.metodoPago.toUpperCase()}</div>
                  </div>
                </div>

                <table className="invoice-items-table">
                  <thead>
                    <tr>
                      <th>CANT.</th>
                      <th>UNID.</th>
                      <th>DESCRIPCIÓN</th>
                      <th>P. UNIT</th>
                      <th>TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrderForInvoice.items.map((item, i) => (
                      <tr key={i}>
                        <td>{item.quantity}</td>
                        <td>NIU</td>
                        <td>{(item.name || '').toUpperCase()}</td>
                        <td>S/{Number(item.price || item.clubPrice || 0).toFixed(2)}</td>
                        <td>S/{(Number(item.quantity) * Number(item.price || item.clubPrice || 0)).toFixed(2)}</td>
                      </tr>
                    ))}
                    {[...Array(Math.max(0, 8 - selectedOrderForInvoice.items.length))].map((_, i) => (
                      <tr key={`empty-${i}`} className="empty-row">
                        <td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="invoice-summary-section">
                  <div className="summary-left">
                    <p className="amount-text"><strong>SON:</strong> {Number(selectedOrderForInvoice.total || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })} SOLES</p>
                    <div className="qr-container">
                      <div className="qr-placeholder">
                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=DOITE-USA-ELITE-${selectedOrderForInvoice.id}`} alt="QR" />
                      </div>
                      <div className="qr-text">
                        <p>Representación impresa de la Boleta de Venta Electrónica (Interna).</p>
                        <p>Consulte su validez en: doiteusa.pe/comprobantes</p>
                      </div>
                    </div>
                  </div>
                  <div className="summary-right">
                    <div className="summary-line">
                      <span>OP. GRAVADA</span>
                      <span>S/{(Number(selectedOrderForInvoice.total || 0) / 1.18).toFixed(2)}</span>
                    </div>
                    <div className="summary-line">
                      <span>I.G.V. (18%)</span>
                      <span>S/{(Number(selectedOrderForInvoice.total || 0) - (Number(selectedOrderForInvoice.total || 0) / 1.18)).toFixed(2)}</span>
                    </div>
                    <div className="summary-line total-highlight">
                      <span>TOTAL A PAGAR</span>
                      <span>S/{Number(selectedOrderForInvoice.total || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="invoice-footer">
                  <div className="thanks-msg">¡GRACIAS POR SU PREFERENCIA!</div>
                  <div className="notices">
                    <p>Este comprobante es válido para efectos de garantía y control interno del cliente.</p>
                    <p>Cambios permitidos hasta 7 días después de la compra con el empaque original.</p>
                  </div>
                  <div className="security-stamp">
                    AUTORIZADO POR SISTEMA ELITE V1.0 - {selectedOrderForInvoice.id.toUpperCase()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="sunat-placeholder">
                <div className="placeholder-content">
                  <span className="icon">🔒</span>
                  <h3>Integración SUNAT en Proceso</h3>
                  <p>Estamos trabajando para conectar este panel con los servidores de SUNAT para facturación electrónica directa.</p>
                  <p>Por ahora, utilice la opción <strong>"SIN SUNAT"</strong> para emitir comprobantes internos.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
