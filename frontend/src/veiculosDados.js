// ============================================================================
// 1. LINHAS DE CRÉDITO E TAXAS DO SISTEMA (USADAS NO BANCO INTEIRO E PELA IA)
// ============================================================================
export const LINHAS_EMPRESTIMO = {
  pessoal: { nome: "Crédito Pessoal Digital", taxa: 0.0349, cet: "54,80%" },
  consignado: { nome: "Consignado INSS / Público", taxa: 0.0166, cet: "23,40%" },
  garantia: { nome: "Garantia Veículo / Imóvel", taxa: 0.0109, cet: "15,10%" },
  pj: { nome: "Capital de Giro PJ", taxa: 0.0189, cet: "27,15%" },
  ecoAuto: { nome: "Financiamento Verde / Elétricos", taxa: 0.0099, cet: "12,80%" }
};

// ============================================================================
// 2. CATÁLOGO VIP / SHOWROOM (VEÍCULOS COM FOTOS REAIS HOMOLOGADAS)
// Usado para exibição rápida e também para a Veltrix AI responder instantaneamente
// ============================================================================
export const BASE_VEICULOS = [
  // --- CARROS DESTACADOS ---
  {
    id: 1,
    nome: "Honda Civic Touring 1.5 Turbo",
    marca: "Honda",
    modelo: "Civic",
    ano: "2026",
    tipo: "Carro",
    fipe: 265900,
    foto: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800&auto=format&fit=crop"
  },
  {
    id: 2,
    nome: "Toyota Corolla Altis Hybrid",
    marca: "Toyota",
    modelo: "Corolla",
    ano: "2026",
    tipo: "Carro",
    fipe: 198900,
    foto: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop"
  },
  {
    id: 3,
    nome: "BMW 320i M Sport",
    marca: "BMW",
    modelo: "320i",
    ano: "2026",
    tipo: "Carro",
    fipe: 365950,
    foto: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop"
  },

  // --- 100% ELÉTRICOS & HÍBRIDOS (LINHA VERDE) ---
  {
    id: 4,
    nome: "BYD Seal AWD 530cv",
    marca: "BYD",
    modelo: "Seal",
    ano: "2026",
    tipo: "Elétrico",
    fipe: 299800,
    foto: "https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800&auto=format&fit=crop"
  },
  {
    id: 5,
    nome: "BYD Dolphin Mini EV",
    marca: "BYD",
    modelo: "Dolphin Mini",
    ano: "2026",
    tipo: "Elétrico",
    fipe: 119800,
    foto: "https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop"
  },
  {
    id: 6,
    nome: "GWM Haval H6 GT PHEV",
    marca: "GWM",
    modelo: "Haval H6",
    ano: "2026",
    tipo: "Híbrido",
    fipe: 319000,
    foto: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop"
  },

  // --- MOTOS DESTACADAS ---
  {
    id: 7,
    nome: "Yamaha YZF-R6 Supersport",
    marca: "Yamaha",
    modelo: "YZF-R6",
    ano: "2024",
    tipo: "Moto",
    fipe: 64900,
    foto: "https://images.unsplash.com/photo-1558980394-0a06c4631733?w=800&auto=format&fit=crop"
  },
  {
    id: 8,
    nome: "Honda CB 500F ABS",
    marca: "Honda",
    modelo: "CB 500F",
    ano: "2026",
    tipo: "Moto",
    fipe: 43900,
    foto: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop"
  },
  {
    id: 9,
    nome: "BMW R 1250 GS Adventure",
    marca: "BMW",
    modelo: "R 1250 GS",
    ano: "2026",
    tipo: "Moto",
    fipe: 129800,
    foto: "https://images.unsplash.com/photo-1615172282427-9a57ef2d142e?w=800&auto=format&fit=crop"
  },

  // --- VUCs, CAMINHÕES 3/4 E PESADOS ---
  {
    id: 10,
    nome: "Kia Bongo K2500 4x4 Chassi 3/4",
    marca: "Kia",
    modelo: "Bongo",
    ano: "2026",
    tipo: "Caminhão",
    fipe: 174900,
    foto: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&auto=format&fit=crop"
  },
  {
    id: 11,
    nome: "Hyundai HR 2.5 Turbo Baú",
    marca: "Hyundai",
    modelo: "HR",
    ano: "2026",
    tipo: "Caminhão",
    fipe: 179900,
    foto: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&auto=format&fit=crop"
  },
  {
    id: 12,
    nome: "Scania R 450 Highline 6x2",
    marca: "Scania",
    modelo: "R 450",
    ano: "2026",
    tipo: "Caminhão",
    fipe: 890000,
    foto: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&auto=format&fit=crop"
  },
  {
    id: 13,
    nome: "Volvo FH 540 Globetrotter 6x4",
    marca: "Volvo",
    modelo: "FH 540",
    ano: "2026",
    tipo: "Caminhão",
    fipe: 1020000,
    foto: "https://images.unsplash.com/photo-1586191582056-a65526955a82?w=800&auto=format&fit=crop"
  },

  // --- IMPLEMENTOS & CARRETAS ---
  {
    id: 14,
    nome: "Carreta Tanque Combustível 45.000L",
    marca: "Randon",
    modelo: "Carreta Tanque",
    ano: "2025",
    tipo: "Carreta",
    fipe: 330000,
    foto: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=800&auto=format&fit=crop"
  },
  {
    id: 15,
    nome: "Carreta Graneleira 4 Eixos Distanciados",
    marca: "Randon",
    modelo: "Carreta Graneleira",
    ano: "2026",
    tipo: "Carreta",
    fipe: 265000,
    foto: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&auto=format&fit=crop"
  }
]; 
