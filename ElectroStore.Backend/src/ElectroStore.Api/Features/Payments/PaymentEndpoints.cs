using System.Security.Claims;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Payments;

public static class PaymentEndpoints
{
    public static void MapPayments(this RouteGroupBuilder api) =>
        api.MapGet("/orders/{orderId:guid}/payment", Get).RequireAuthorization().WithTags("Pagamentos")
            .Produces<Payment>().ProducesProblem(404);

    private static async Task<IResult> Get(Guid orderId, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        var userId = principal.UserId();
        var payment = await db.Orders.AsNoTracking().Where(x => x.Id == orderId && x.UserId == userId)
            .Select(x => x.Payment).SingleOrDefaultAsync(cancellation);
        return payment is null ? Problems.Missing("Pagamento não encontrado.") : Results.Ok(payment);
    }
}
