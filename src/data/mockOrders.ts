import type { Order } from "@/types/order";
import { MOCK_DISHES } from "@/data/mockDishes";

export const mockOrders: Order[] = [
  {
    id: "1",
    dishId: "1",
    quantity: 2,
    total: MOCK_DISHES[0].price * 2,
    status: "preparing",
    createdAt: "2026-11-25T12:30:00",
    isSynced: true,
  },
  {
    id: "2",
    dishId: "2",
    quantity: 1,
    total: MOCK_DISHES[1].price,
    status: "delivering",
    createdAt: "2026-11-25T13:15:00",
    isSynced: true,
  },
  {
    id: "3",
    dishId: "3",
    quantity: 2,
    total: MOCK_DISHES[2].price * 2,
    status: "delivered",
    createdAt: "2026-11-24T19:00:00",
    isSynced: true,
  },
];
