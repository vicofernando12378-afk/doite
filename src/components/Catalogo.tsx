import React, { useState } from 'react';
import './Catalogo.css';

export interface Product {
  id: number;
  code: string;
  name: string;
  regularPrice: number;
  clubPrice: number;
  purchasePrice: number;
  technology: string;
  image: string;
  inStock: boolean;
  shipsToday: boolean;
  category: string;
  description?: string;
  stock: number;
}

interface CatalogoProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
}

const Catalogo: React.FC<CatalogoProps> = ({ products, onAddToCart }) => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [filter, setFilter] = useState('Todos');

  const categories = ['Todos', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = filter === 'Todos' 
    ? products 
    : products.filter(p => p.category === filter);

  const openDetails = (product: Product) => {
    setSelectedProduct(product);
    document.body.style.overflow = 'hidden'; // Prevent scroll
  };

  const closeDetails = () => {
    setSelectedProduct(null);
    document.body.style.overflow = 'auto';
  };

  return (
    <div className="catalogo-view">
      <header className="catalogo-header">
        <div className="catalogo-hero">
          <h1>CATÁLOGO OFICIAL</h1>
          <p>Equipamiento de alto rendimiento para el ejecutivo moderno.</p>
        </div>
        
        <div className="filter-bar">
          {categories.map(cat => (
            <button 
              key={cat} 
              className={`filter-btn ${filter === cat ? 'active' : ''}`}
              onClick={() => setFilter(cat)}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <main className="catalogo-grid-container">
        <div className="products-grid">
          {filteredProducts.map(product => (
            <article 
              key={product.id} 
              className="catalogo-card"
              onClick={() => openDetails(product)}
            >
              <div className="card-image-wrapper">
                {product.shipsToday && <span className="badge">NUEVO</span>}
                <img src={product.image} alt={product.name} loading="lazy" />
                <div className="overlay-info">
                  <span>VER DETALLES</span>
                </div>
              </div>
              <div className="card-content">
                <span className="card-category">{product.category}</span>
                <h3 className="card-title">{product.name}</h3>
                <div className="card-prices">
                  <span className="price-new">S/{(product.clubPrice || 0).toFixed(2)}</span>
                  <span className="price-old">S/{(product.regularPrice || 0).toFixed(2)}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Product Details Panel (Drawer) */}
      <div className={`details-drawer ${selectedProduct ? 'open' : ''}`}>
        <div className="drawer-overlay" onClick={closeDetails}></div>
        <div className="drawer-content">
          <button className="close-drawer" onClick={closeDetails}>✕</button>
          
          {selectedProduct && (
            <div className="product-details">
              <div className="details-image">
                <img src={selectedProduct.image} alt={selectedProduct.name} />
              </div>
              <div className="details-info">
                <span className="details-category">{selectedProduct.category}</span>
                <h2 className="details-title">{selectedProduct.name}</h2>
                <div className="details-prices">
                  <span className="price-main">S/{(selectedProduct.clubPrice || 0).toFixed(2)}</span>
                  <span className="price-sub">Precio Regular: S/{(selectedProduct.regularPrice || 0).toFixed(2)}</span>
                </div>
                
                <div className="details-meta">
                  <p><strong>Tecnología:</strong> {selectedProduct.technology}</p>
                  <p><strong>Estado:</strong> {selectedProduct.inStock ? '✅ En Stock' : '❌ Agotado'}</p>
                  {selectedProduct.shipsToday && <p className="ships-today">🚀 Envío hoy mismo</p>}
                </div>

                <div className="details-description">
                  <h3>Descripción</h3>
                  <p>
                    {selectedProduct.description || 
                      `El modelo ${selectedProduct.name} ha sido diseñado con los estándares más altos de la industria. 
                      Ideal para quienes buscan un equilibrio entre estilo ejecutivo y durabilidad en exteriores. 
                      Cuenta con tecnología ${selectedProduct.technology} para máxima seguridad.`}
                  </p>
                </div>

                <button 
                  className="add-to-cart-btn"
                  onClick={() => {
                    onAddToCart(selectedProduct);
                    closeDetails();
                  }}
                  disabled={!selectedProduct.inStock}
                >
                  {selectedProduct.inStock ? 'AÑADIR AL CARRITO' : 'AGOTADO'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Catalogo;
