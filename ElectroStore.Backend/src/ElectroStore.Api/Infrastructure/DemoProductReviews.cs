using ElectroStore.Api.Features.Products;

namespace ElectroStore.Api.Infrastructure;

internal static class DemoProductReviews
{
    private static readonly (string Slug, ProductReviewResponse Review)[] Reviews =
    [
        Sample("headset-volt-h7", 1, "Lívia M.", 5, "Usei em duas partidas longas e o arco continuou confortável. O pessoal ouviu minha voz com clareza pelo microfone."),
        Sample("headset-volt-h7", 2, "Caio R.", 4, "O som é bom para jogar à noite. Preferi desligar o surround virtual quando fui ouvir música."),
        Sample("teclado-forge-k75", 3, "Bia A.", 5, "O teclado liberou espaço para o mouse sem que eu perdesse as setas. Gostei da resposta dos switches ao digitar."),
        Sample("mouse-pulse-m8", 4, "Davi P.", 4, "Leve e fácil de ajustar. A conexão pelo receptor funcionou logo de primeira no meu computador."),
        Sample("gpu-vector-rx", 5, "Nina C.", 5, "Instalei para jogar em QHD. Medi o espaço antes e a placa coube certinho no gabinete."),
        Sample("monitor-apex-q27", 6, "Bruno L.", 5, "A diferença de fluidez apareceu assim que configurei os 180 Hz. A área da tela também me ajuda no trabalho."),
        Sample("pelucia-raposa-volt", 7, "Ana V.", 5, "A raposinha é macia e ficou bem na prateleira ao lado do monitor."),
    ];

    // As amostras pertencem ao catálogo fictício e não criam contas, compras ou avaliações persistidas.
    public static IEnumerable<ProductReviewResponse> For(string slug) =>
        Reviews.Where(item => item.Slug == slug).Select(item => item.Review);

    private static (string, ProductReviewResponse) Sample(string slug, int id, string author, int rating, string comment) =>
        (slug, new(new Guid(id, 0, 0, new byte[8]), author, rating, comment,
            new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero).AddDays(id), true));
}
