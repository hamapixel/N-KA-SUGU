import { Bike, Car, Hammer, Smartphone, ShoppingBasket, Zap, Shirt, Refrigerator, Building2 } from 'lucide-react';

export const categories = [
  { id: 'phones', name: 'Téléphones', Icon: Smartphone },
  { id: 'motos', name: 'Motos', Icon: Bike },
  { id: 'auto', name: 'Auto', Icon: Car },
  { id: 'tools', name: 'Quincaillerie', Icon: Hammer },
  { id: 'building', name: 'Construction', Icon: Building2 },
  { id: 'food', name: 'Alimentation', Icon: ShoppingBasket },
  { id: 'electric', name: 'Électricité', Icon: Zap },
  { id: 'appliances', name: 'Électroménager', Icon: Refrigerator },
  { id: 'clothes', name: 'Habillement', Icon: Shirt },
] as const;
