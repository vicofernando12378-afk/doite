import React, { useState } from 'react';
import type { Product } from './Catalogo';
import './Cart.css';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, updateDoc, doc, increment } from 'firebase/firestore';

export interface CartItem extends Product {
  quantity: number;
}

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: number, delta: number) => void;
  onRemove: (id: number) => void;
  onSuccess: () => void;
}

const Cart: React.FC<CartProps> = ({ isOpen, onClose, items, onUpdateQuantity, onRemove, onSuccess }) => {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<'delivery' | 'mercadopago'>('delivery');
  const [customerData, setCustomerData] = useState({
    nombre: '',
    dni: '',
    telefono: '',
    direccion: '',
    referencia: '',
    departamento: 'Arequipa'
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + (Number(item.clubPrice || 0) * Number(item.quantity || 0)), 0);

  const handleCheckout = () => {
    setCheckoutStep('checkout');
  };

  const handleFinishOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      // 1. Create Order
      const orderData = {
        customer: { ...customerData, metodoPago: paymentMethod },
        items: items.map(item => ({ 
          id: item.id, 
          name: item.name, 
          quantity: Number(item.quantity), 
          price: Number(item.clubPrice) 
        })),
        total: subtotal,
        status: 'Pestaña', // Initial status
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'doite_orders'), orderData);

      // 2. Reduce Stock
      for (const item of items) {
        const prodRef = doc(db, 'doite_products', item.id.toString());
        await updateDoc(prodRef, {
          stock: increment(-item.quantity)
        });
      }

      setCheckoutStep('success');
      onSuccess();
    } catch (error) {
      console.error("Error creating order:", error);
      alert("Hubo un error al procesar tu pedido. Por favor intenta de nuevo.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="cart-drawer-container">
      <div className="cart-overlay" onClick={onClose}></div>
      <div className="cart-content">
        <header className="cart-header">
          <button className="back-btn" onClick={() => checkoutStep === 'cart' ? onClose() : setCheckoutStep('cart')}>
            {checkoutStep === 'cart' ? '✕' : '←'}
          </button>
          <h2>{checkoutStep === 'cart' ? 'TU CARRITO' : checkoutStep === 'checkout' ? 'FINALIZAR COMPRA' : '¡PEDIDO RECIBIDO!'}</h2>
        </header>

        {checkoutStep === 'cart' && (
          <div className="cart-main">
            {items.length === 0 ? (
              <div className="empty-cart">
                <p>Tu carrito está vacío.</p>
                <button className="btn-primary" onClick={onClose}>VER PRODUCTOS</button>
              </div>
            ) : (
              <>
                <div className="cart-items-list">
                  {items.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="item-img">
                        <img src={item.image} alt={item.name} />
                      </div>
                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <span className="item-price">S/{(item.clubPrice || 0).toFixed(2)}</span>
                        <div className="quantity-controls">
                          <button onClick={() => onUpdateQuantity(item.id, -1)} disabled={item.quantity <= 1}>-</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => onUpdateQuantity(item.id, 1)}>+</button>
                        </div>
                      </div>
                      <button className="remove-item" onClick={() => onRemove(item.id)}>🗑️</button>
                    </div>
                  ))}
                </div>
                
                <footer className="cart-footer">
                  <div className="totals">
                    <div className="total-row">
                      <span>Subtotal</span>
                      <span>S/{(subtotal || 0).toFixed(2)}</span>
                    </div>
                    <div className="total-row grand-total">
                      <span>Total</span>
                      <span>S/{(subtotal || 0).toFixed(2)}</span>
                    </div>
                  </div>
                  <button className="checkout-btn" onClick={handleCheckout}>CONTINUAR COMPRA</button>
                </footer>
              </>
            )}
          </div>
        )}

        {checkoutStep === 'checkout' && (
          <form className="checkout-form" onSubmit={handleFinishOrder}>
            <div className="form-section">
              <h3>Datos de Entrega</h3>
              <input type="text" placeholder="Nombre completo" value={customerData.nombre} onChange={e => setCustomerData({...customerData, nombre: e.target.value})} required />
              <input type="text" placeholder="DNI / RUC" value={customerData.dni} onChange={e => setCustomerData({...customerData, dni: e.target.value})} required />
              <input type="tel" placeholder="Teléfono" value={customerData.telefono} onChange={e => setCustomerData({...customerData, telefono: e.target.value})} required />
              <input type="text" placeholder="Dirección exacta" value={customerData.direccion} onChange={e => setCustomerData({...customerData, direccion: e.target.value})} required />
              <input type="text" placeholder="Referencia" value={customerData.referencia} onChange={e => setCustomerData({...customerData, referencia: e.target.value})} required />
              <select value={customerData.departamento} onChange={e => setCustomerData({...customerData, departamento: e.target.value})}>
                <option value="Arequipa">Arequipa (Cercado)</option>
                <option value="Cayma">Cayma</option>
                <option value="Yanahuara">Yanahuara</option>
                <option value="JLByR">JLByR</option>
                <option value="Otros">Otros distritos</option>
              </select>
            </div>

            <div className="form-section">
              <h3>Método de Pago</h3>
              <div className="payment-options">
                <label className={`payment-option ${paymentMethod === 'delivery' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="payment" 
                    checked={paymentMethod === 'delivery'} 
                    onChange={() => setPaymentMethod('delivery')} 
                  />
                  <span>Contra entrega (Delivery)</span>
                </label>
                <label className={`payment-option ${paymentMethod === 'mercadopago' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="payment" 
                    checked={paymentMethod === 'mercadopago'} 
                    onChange={() => setPaymentMethod('mercadopago')} 
                  />
                  <span>Mercado Pago (Test Mode)</span>
                </label>
              </div>
            </div>

            <div className="order-summary">
              <div className="total-row grand-total">
                <span>Total a pagar</span>
                <span>S/{(subtotal || 0).toFixed(2)}</span>
              </div>
            </div>

            <button type="submit" className="finish-btn" disabled={isProcessing}>
              {isProcessing ? 'PROCESANDO...' : (paymentMethod === 'mercadopago' ? 'IR A PAGAR (TEST)' : 'CONFIRMAR PEDIDO')}
            </button>
          </form>
        )}

        {checkoutStep === 'success' && (
          <div className="success-view">
            <div className="success-icon">✔️</div>
            <h3>¡Gracias por tu compra!</h3>
            <p>Tu pedido ha sido procesado exitosamente. Recibirás un correo de confirmación en breve.</p>
            <p className="order-num">Orden: #DOITE-{Math.floor(Math.random() * 9000) + 1000}</p>
            <button className="btn-primary" onClick={() => { onClose(); setCheckoutStep('cart'); }}>VOLVER A LA TIENDA</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
