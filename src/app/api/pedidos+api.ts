import type { Order } from "@/types/order";

const pedidos: Order[] = [];

export async function POST(request: Request) {
  try {
    const pedido: Order = await request.json();

    if (!pedido.id || !pedido.dishId || pedido.quantity <= 0) {
      return Response.json({ erro: "Pedido inválido" }, { status: 400 });
    }

    const existente = pedidos.find((p) => p.id === pedido.id);

    if (existente) {
      return Response.json(existente);
    }

    const novoPedido: Order = {
      ...pedido,
      isSynced: true,
    };

    pedidos.push(novoPedido);

    console.log("Pedido recebido:", novoPedido.id);

    return Response.json(novoPedido, { status: 201 });
  } catch {
    return Response.json({ erro: "Erro ao receber pedido" }, { status: 500 });
  }
}

export function GET() {
  return Response.json(pedidos);
}
