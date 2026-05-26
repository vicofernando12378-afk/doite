import React, { useState } from 'react';
import './SaludEjecutiva.css';

interface Article {
  id: number;
  category: string;
  title: string;
  date: string;
  content: React.ReactNode;
  image: string;
}

const SaludEjecutiva: React.FC<{ onBackToTop: () => void }> = ({ onBackToTop }) => {
  const [selectedId, setSelectedId] = useState(1);

  const articles: Article[] = [
    {
      id: 1,
      category: 'SALUD LABORAL',
      title: 'Ergonomía en Terreno: Guía para Analistas de Crédito',
      date: '2026-03-15',
      image: '/assets/blog_executive_terrain.png', // We'll need to move the generated images or use the paths
      content: (
        <>
          <h3>Ergonomía en Terreno</h3>
          <p>Los analistas de crédito en Arequipa enfrentan desafíos únicos. Caminar por zonas pedregosas como Paucarpata o Cerro Colorado requiere no solo buenos zapatos, sino una técnica adecuada.</p>
          
          <div className="section">
            <h4>1. Distribución de Carga</h4>
            <p>Asegúrate de que tu mochila Doite esté ajustada correctamente. El peso debe recaer un 70% en la cadera y un 30% en los hombros para evitar fatiga lumbar durante las visitas de campo.</p>
          </div>

          <div className="section">
            <h4>2. Técnica de Caminata en Pedregales</h4>
            <p>Al caminar sobre sillar suelto o piedras, mantén el centro de gravedad bajo y las rodillas ligeramente flexionadas. Esto reduce el impacto en las articulaciones y mejora el equilibrio.</p>
          </div>

          <div className="section">
            <h4>3. El Calzado Correcto</h4>
            <p>Un analista ejecutivo necesita una bota que ofrezca soporte de tobillo sin perder la elegancia. Nuestra línea Heritage Tech combina cuero premium con suelas de alta tracción.</p>
          </div>

          <div className="cta-box">
            <button className="cta-button" onClick={onBackToTop}>VER CALZADO RECOMENDADO</button>
          </div>
        </>
      )
    },
    {
      id: 2,
      category: 'NUTRICIÓN',
      title: 'Hidratación y Rendimiento en la Sierra',
      date: '2026-03-20',
      image: '/assets/blog_sierra_hydration.png',
      content: (
        <>
          <h3>Hidratación y Rendimiento</h3>
          <p>La deshidratación es la principal causa de fatiga en ejecutivos de campo en regiones de altura. El aire seco de la sierra acelera la pérdida de líquidos de forma imperceptible.</p>
          
          <div className="tips-grid">
            <div className="tip">
              <strong>Frecuencia:</strong> Bebe pequeños sorbos cada 20 minutos, incluso si no tienes sed.
            </div>
            <div className="tip">
              <strong>Electrólitos:</strong> En jornadas largas de sol arequipeño, el agua sola no basta. Incorpora sales minerales.
            </div>
            <div className="tip">
              <strong>Protección Solar:</strong> No olvides que la radiación UV en Arequipa es de las más altas del mundo. Usa equipo Doite con protección UPF+.
            </div>
          </div>

          <div className="cta-box">
            <button className="cta-button" onClick={onBackToTop}>VER EQUIPO RECOMENDADO</button>
          </div>
        </>
      )
    }
  ];

  const selectedArticle = articles.find(a => a.id === selectedId) || articles[0];

  return (
    <div className="salud-container">
      <div className="salud-content">
        {/* Sidebar */}
        <aside className="salud-sidebar">
          <h2 className="sidebar-title">ARTÍCULOS DESTACADOS</h2>
          <div className="articles-list">
            {articles.map(article => (
              <div 
                key={article.id} 
                className={`article-card ${selectedId === article.id ? 'active' : ''}`}
                onClick={() => setSelectedId(article.id)}
              >
                <span className="article-category">{article.category}</span>
                <h3 className="article-title">{article.title}</h3>
                <span className="article-date">{article.date}</span>
                <div className="arrow-icon">→</div>
              </div>
            ))}
          </div>

          {/* Consulta Ergonómica Card */}
          <div className="consult-card">
            <div className="consult-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>
            </div>
            <h3>Consulta Ergonómica</h3>
            <p>Ofrecemos charlas corporativas sobre salud en campo para equipos de microfinanzas.</p>
            <button className="consult-btn">SABER MÁS</button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="salud-main">
          <div className="article-view">
            <div className="hero-container">
              <img src={selectedArticle.image} alt={selectedArticle.title} className="hero-image" />
            </div>
            <div className="article-body">
              {selectedArticle.content}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SaludEjecutiva;
