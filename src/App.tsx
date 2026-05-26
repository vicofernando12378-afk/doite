import { useState, useEffect } from 'react';
import { Facebook, Instagram, Linkedin, Book, MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import './App.css';
import SaludEjecutiva from './components/SaludEjecutiva';
import Catalogo from './components/Catalogo';
import type { Product } from './components/Catalogo';
import Cart from './components/Cart';
import type { CartItem } from './components/Cart';
import AdminDashboard from './components/AdminDashboard';
import { db } from './firebase';
import { collection, query, onSnapshot, doc, setDoc } from 'firebase/firestore';

// Mock Data from Doite USA with extra details
const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    code: 'DOITE-SEG-001',
    name: 'Bota de Seguridad Nano',
    regularPrice: 390.00,
    clubPrice: 340.00,
    purchasePrice: 185.00,
    technology: 'Suela Antipenetrante / 18kV',
    image: '/assets/nano.jpg',
    inStock: true,
    shipsToday: true,
    category: 'Seguridad',
    description: 'Bota táctica de alto rendimiento con puntera de composite y suela anti-deslizante. Diseñada para entornos exigentes.',
    stock: 12
  },
  {
    id: 2,
    code: 'DOITE-TRK-002',
    name: 'Botín Trekking DuoFoun',
    regularPrice: 290.00,
    clubPrice: 240.00,
    purchasePrice: 130.00,
    technology: 'Trekking Alto Agarre',
    image: '/assets/duofoun.jpg',
    inStock: true,
    shipsToday: false,
    category: 'Trekking',
    description: 'Perfecto para senderos técnicos. El DuoFoun combina una suela de alta tracción con un soporte de tobillo superior.',
    stock: 8
  },
  {
    id: 3,
    code: 'DOITE-SND-003',
    name: 'Senderismo Storm',
    regularPrice: 290.00,
    clubPrice: 240.00,
    purchasePrice: 120.00,
    technology: 'Transpirable Todoterreno',
    image: '/assets/storm.jpg',
    inStock: true,
    shipsToday: true,
    category: 'Senderismo',
    description: 'Ligereza y flexibilidad para caminatas de fin de semana. Resistente al agua.',
    stock: 15
  },
  {
    id: 4,
    code: 'DOITE-SEG-004',
    name: 'Bota Acolchada JCBOOT',
    regularPrice: 290.00,
    clubPrice: 240.00,
    purchasePrice: 135.00,
    technology: 'Doble Densidad Alta Visibilidad',
    image: '/assets/jcboot.jpg',
    inStock: true,
    shipsToday: true,
    category: 'Seguridad',
    description: 'Seguridad con estilo. La JCBOOT integra elementos de alta visibilidad.',
    stock: 6
  },
  {
    id: 5,
    code: 'DOITE-TRK-005',
    name: 'Botín Kinesis',
    regularPrice: 290.00,
    clubPrice: 240.00,
    purchasePrice: 128.00,
    technology: 'Control Terrenos Irregulares',
    image: '/assets/kinesis.jpg',
    inStock: true,
    shipsToday: false,
    category: 'Trekking',
    description: 'Agilidad pura. Diseñado para terrenos cambiantes.',
    stock: 10
  },
  {
    id: 6,
    code: 'DOITE-CSL-006',
    name: 'Bota Chelsea Evander',
    regularPrice: 290.00,
    clubPrice: 240.00,
    purchasePrice: 118.00,
    technology: 'Paneles elásticos con suela ligera',
    image: '/assets/evander.png',
    inStock: true,
    shipsToday: true,
    category: 'Casual',
    description: 'El estilo ejecutivo se une a la comodidad de Doite.',
    stock: 20
  },
  {
    id: 7,
    code: 'DOITE-CSL-007',
    name: 'Zapatilla Urban Peak',
    regularPrice: 210.00,
    clubPrice: 180.00,
    purchasePrice: 90.00,
    technology: 'Grip Urban-Tech',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=1000&auto=format&fit=crop',
    inStock: true,
    shipsToday: true,
    category: 'Casual',
    description: 'Diseño minimalista para el día a día.',
    stock: 14
  },
  {
    id: 8,
    code: 'DOITE-TRK-008',
    name: 'Botín Terra Force',
    regularPrice: 450.00,
    clubPrice: 395.00,
    purchasePrice: 215.00,
    technology: 'Gore-Tex / Vibram',
    image: 'https://images.unsplash.com/photo-1520639889413-5b55869b03d5?q=80&w=1000&auto=format&fit=crop',
    inStock: true,
    shipsToday: false,
    category: 'Trekking',
    description: 'El estándar de oro para el montañismo.',
    stock: 5
  }
];

const ADMIN_CREDENTIALS = { user: 'ADMIN', pass: 'admin' };

function App() {
  const [scrolled, setScrolled] = useState(false);
  const [activeView, setActiveView] = useState('home');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ user: '', pass: '' });

  // Load products from Firestore
  useEffect(() => {
    const q = query(collection(db, 'doite_products'));
    const unsub = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        seedProducts();
      } else {
        const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as Product));
        setProducts(prods);
      }
    });
    return () => unsub();
  }, []);

  const seedProducts = async () => {
    for (const product of MOCK_PRODUCTS) {
      await setDoc(doc(db, 'doite_products', product.id.toString()), {
        ...product,
        stock: 10,
        inStock: true
      });
    }
  };

  // Handle scroll for transparent navbar effect
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const goToHome = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToSalud = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setActiveView('salud');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToCatalogo = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setActiveView('catalogo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginForm.user === ADMIN_CREDENTIALS.user && loginForm.pass === ADMIN_CREDENTIALS.pass) {
      setIsAdmin(true);
      setShowAdminLogin(false);
      setActiveView('admin');
    } else {
      alert('Credenciales incorrectas');
    }
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert('Producto agotado');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          alert('No hay más stock disponible');
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(item => 
      item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
    ));
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const finalizePurchase = () => {
    setCart([]);
    setIsCartOpen(false);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-container">
      {/* 1. NAVBAR */}
      <nav className={`navbar ${scrolled || activeView !== 'home' ? 'nav-scrolled' : ''}`}>
        <div className="navbar-container">
          <div className="navbar-left">
            <button className="menu-btn" onClick={() => setIsMenuOpen(true)}>☰ MENU</button>
            <div className="desktop-links">
              <a href="#" onClick={goToHome} className={activeView === 'home' ? 'active-nav' : ''}>INICIO</a>
              <a href="#" onClick={goToCatalogo} className={activeView === 'catalogo' ? 'active-nav' : ''}>CATÁLOGO</a>
              <a href="#" onClick={goToSalud} className={activeView === 'salud' ? 'active-nav' : ''}>SALUD EJECUTIVA</a>
            </div>
          </div>
          
          <div className="navbar-brand">
            <img 
              src="/assets/logo.png" 
              alt="Doite USA" 
              className="huge-logo" 
              onClick={goToHome}
              style={{ cursor: 'pointer' }}
            />
          </div>

          <div className="navbar-right">
            <a href="#" onClick={(e) => e.preventDefault()}>BUSCAR 🔍</a>
            {!isAdmin ? (
              <a href="#" onClick={(e) => { e.preventDefault(); setShowAdminLogin(true); }}>CUENTA 👤</a>
            ) : (
              <a href="#" onClick={(e) => { e.preventDefault(); setActiveView('admin'); }} className="admin-link">ADMIN 🛠️</a>
            )}
            <a href="#" onClick={(e) => { e.preventDefault(); setIsCartOpen(true); }} className="cart-link">
              CARRITO 🛒 {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </a>
          </div>
        </div>
      </nav>

      {/* MOBILE MENU OVERLAY */}
      <div className={`mobile-menu-overlay ${isMenuOpen ? 'active' : ''}`} onClick={() => setIsMenuOpen(false)}>
        <div className={`mobile-menu ${isMenuOpen ? 'open' : ''}`} onClick={e => e.stopPropagation()}>
          <div className="mobile-menu-header">
            <img src="/assets/logo.png" alt="Doite USA" className="mobile-menu-logo" />
            <button className="close-menu" onClick={() => setIsMenuOpen(false)}>&times;</button>
          </div>
          
          <nav className="mobile-menu-links">
            <a href="#" onClick={(e) => { setIsMenuOpen(false); goToHome(e); }}>INICIO</a>
            <a href="#" onClick={(e) => { setIsMenuOpen(false); goToCatalogo(e); }}>CATÁLOGO</a>
            <a href="#" onClick={(e) => { setIsMenuOpen(false); goToSalud(e); }}>SALUD EJECUTIVA</a>
            
            <div className="mobile-menu-divider"></div>
            
            {!isAdmin ? (
              <a href="#" onClick={(e) => { e.preventDefault(); setIsMenuOpen(false); setShowAdminLogin(true); }}>
                CUENTA 👤
              </a>
            ) : (
              <a href="#" onClick={(e) => { e.preventDefault(); setIsMenuOpen(false); setActiveView('admin'); }} className="admin-link-mobile">
                PANEL ADMIN 🛠️
              </a>
            )}
            
            <a href="#" onClick={(e) => { e.preventDefault(); setIsMenuOpen(false); setIsCartOpen(true); }}>
              CARRITO 🛒
            </a>
          </nav>

          <div className="mobile-menu-footer">
            <p>Sede Arequipa: Av. Cayma 608</p>
            <p>Tel: +51 991 598 812</p>
          </div>
        </div>
      </div>

      <main>
        {activeView === 'home' && (
          <>
            {/* 2. MEGA HERO SECTION */}
            <section className="hero-banner">
              <div className="hero-overlay"></div>
              <video 
                className="hero-video" 
                src="/assets/hero-video.mp4.mp4" 
                autoPlay 
                loop 
                muted 
                playsInline
              ></video>
              <div className="hero-content">
                <h1>LA AVENTURA TE LLAMA</h1>
                <p>Donde los negocios de alto impacto se encuentran con la naturaleza indomable.</p>
                <div className="hero-buttons">
                  <button className="btn-light" onClick={goToCatalogo}>VER CATÁLOGO</button>
                  <button className="btn-dark" onClick={goToSalud}>SALUD EJECUTIVA</button>
                </div>
              </div>
            </section>

            {/* 3. CATEGORY STRIP */}
            <section className="category-strip">
              <div className="cat-item" onClick={goToCatalogo}>
                <img src="/assets/cat_alta_montana.png" alt="Alta Montaña" />
                <span>ALTA MONTAÑA</span>
              </div>
              <div className="cat-item" onClick={goToCatalogo}>
                <img src="/assets/cat_trekking.png" alt="Trekking" />
                <span>TREKKING</span>
              </div>
              <div className="cat-item" onClick={goToCatalogo}>
                <img src="/assets/cat_seguridad.png" alt="Seguridad" />
                <span>SEGURIDAD</span>
              </div>
              <div className="cat-item" onClick={goToCatalogo}>
                <img src="/assets/cat_camping.png" alt="Camping" />
                <span>CAMPING</span>
              </div>
            </section>

            {/* 4. PRODUCT GRID */}
            <section className="featured-products">
              <div className="section-header">
                <h2>RECIÉN LLEGADOS</h2>
                <a href="#" className="view-all" onClick={goToCatalogo}>VER TODO EL CALZADO &rarr;</a>
              </div>

              <div className="products-grid">
                {products.slice(0, 4).map(product => (
                  <article key={product.id} className="lippi-product-card" onClick={goToCatalogo}>
                    <div className="product-image-container">
                      {product.shipsToday && <span className="badge-new">NUEVO</span>}
                      <img src={product.image} alt={product.name} />
                      <div className="quick-add" onClick={(e) => { e.stopPropagation(); addToCart(product); }}>AGREGAR RÁPIDO +</div>
                    </div>
                    
                    <div className="product-info">
                      <span className="product-category">{product.category}</span>
                      <h3 className="product-name">{product.name}</h3>
                      
                      <div className="price-container">
                        <span className="price-current">S/{(product.clubPrice || 0).toFixed(2)}</span>
                        <span className="price-old">S/{(product.regularPrice || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* 5. BRAND STORY BANNER */}
            <section className="brand-story">
              <div className="story-content">
                <h2>TECNOLOGÍA Y RESISTENCIA</h2>
                <p>Equipamiento creado y probado en las condiciones más extremas del mundo para garantizar tu seguridad a cada paso.</p>
                <button className="btn-dark" onClick={(e) => e.preventDefault()}>CONOCE NUESTRA HISTORIA</button>
              </div>
            </section>
          </>
        )}

        {activeView === 'catalogo' && (
          <Catalogo products={products} onAddToCart={addToCart} />
        )}

        {activeView === 'salud' && (
          <SaludEjecutiva onBackToTop={goToHome} />
        )}

        {activeView === 'admin' && isAdmin && (
          <AdminDashboard 
            products={products} 
            onLogout={() => {
              setIsAdmin(false);
              setActiveView('home');
            }} 
            onGoToHome={goToHome}
          />
        )}
      </main>

      {showAdminLogin && (
        <div className="admin-login-modal">
          <div className="modal-overlay" onClick={() => setShowAdminLogin(false)}></div>
          <div className="modal-content">
            <h2>Acceso Administrativo</h2>
            <form onSubmit={handleAdminLogin}>
              <input 
                type="text" 
                placeholder="Usuario" 
                value={loginForm.user}
                onChange={e => setLoginForm({...loginForm, user: e.target.value})}
                required 
              />
              <input 
                type="password" 
                placeholder="Contraseña" 
                value={loginForm.pass}
                onChange={e => setLoginForm({...loginForm, pass: e.target.value})}
                required 
              />
              <button type="submit" className="btn-dark">INGRESAR</button>
            </form>
            <button className="close-btn" onClick={() => setShowAdminLogin(false)}>Cerrar</button>
          </div>
        </div>
      )}

      <Cart 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        items={cart} 
        onUpdateQuantity={updateQuantity} 
        onRemove={removeFromCart}
        onSuccess={finalizePurchase}
      />

      {/* 6. FOOTER */}
      <footer className="doite-footer">
        <div className="footer-main">
          <div className="footer-grid">
            <div className="footer-col col-brand">
              <img src="/assets/logo.png" alt="Doite USA" className="footer-logo-main" onClick={goToHome} style={{ cursor: 'pointer' }} />
              <p className="footer-description">
                Donde el alto trajín de caminar encuentra la elegancia. 
                Equipamiento de alto rendimiento para el ejecutivo que lidera en todo terreno del Perú.
              </p>
              <div className="footer-social">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Facebook">
                  <Facebook size={20} />
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Instagram">
                  <Instagram size={20} />
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="LinkedIn">
                  <Linkedin size={20} />
                </a>
                <a href="https://wa.me/51991598812" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="WhatsApp">
                  <Phone size={20} />
                </a>
              </div>
            </div>

            <div className="footer-col">
              <h4 className="footer-title">EXPLORA TIENDA</h4>
              <nav className="footer-nav">
                <a href="#" onClick={goToCatalogo}>Calzado de Terreno</a>
                <a href="#" onClick={goToCatalogo}>Botas para Vestir</a>
                <a href="#" onClick={goToCatalogo}>Sandalias Confort</a>
                <a href="#" onClick={goToSalud}>Salud y Ergonomía</a>
              </nav>
            </div>

            <div className="footer-col">
              <h4 className="footer-title">SEDE AREQUIPA</h4>
              <div className="contact-info">
                <div className="contact-item">
                  <MapPin size={18} />
                  <span>Av. Cayma 608, Cayma, Arequipa</span>
                </div>
                <div className="contact-item">
                  <Phone size={18} />
                  <span>+51 991 598 812</span>
                </div>
                <div className="contact-item">
                  <Mail size={18} />
                  <span>ventas@doiteusa.pe</span>
                </div>
              </div>
            </div>

            <div className="footer-col">
              <h4 className="footer-title">LEGAL</h4>
              <nav className="footer-nav">
                <a href="#">Términos</a>
                <a href="#">Privacidad</a>
              </nav>
              <div className="reclamaciones-container">
                <div className="reclamaciones-box" onClick={() => window.open('/libro-reclamaciones', '_blank')}>
                  <div className="reclamaciones-flex">
                    <Book size={28} className="reclamaciones-icon" />
                    <div className="reclamaciones-text">
                      <span className="tiny">LIBRO DE</span>
                      <span className="bold">Reclamaciones</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="footer-bottom-bar">
          <div className="footer-bottom-container">
            <p className="copyright">© 2026 DOITE PERU SAC</p>
            <div className="bottom-links">
              <a href="#">CAMBIOS</a>
              <a href="#">SEGURIDAD</a>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Floating Button */}
      <a 
        href="https://wa.me/51991598812" 
        target="_blank" 
        rel="noopener noreferrer" 
        className="whatsapp-float"
        aria-label="Contactar por WhatsApp"
      >
        <MessageCircle size={32} fill="white" />
      </a>
    </div>
  );
}

export default App;
