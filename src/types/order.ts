export interface Order {
  id: string;
  dishId: string;
  quantity: number;
  total: number;
  status: "received" | "preparing" | "delivering" | "delivered";
  createdAt: string;
  isSynced: boolean;
  priority?: boolean;
}
