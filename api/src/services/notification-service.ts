export function notifyAssignee(ticket: { id: string; title: string }, assigneeId: string) {
  console.log(`[notificacao] chamado #${ticket.id.slice(0, 8)} (${ticket.title}) atribuido para ${assigneeId}`)
}
