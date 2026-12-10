using ElectroStore.Api.Features.Categories;
using ElectroStore.Api.Features.Products;

namespace ElectroStore.Api.Infrastructure;

internal static class DemoCatalog
{
    public static Category[] Categories =>
    [
        new("computadores", "Computadores", 1), new("teclados", "Teclados", 2), new("mouses", "Mouses", 3),
        new("monitores", "Monitores", 4), new("hardware", "Hardware", 5), new("consoles", "Consoles", 6),
        new("audio", "Áudio", 7)
    ];

    public static Product[] Products() =>
    [
        Item("headset-volt-h7", "Headset Gamer Volt H7", "Áudio virtual 7.1 com microfone articulável e almofadas macias para longas sessões de jogo.",
            "audio", 279.90m, 349.90m, 28, true, 1, "headset", 3, ("Áudio", "Surround virtual 7.1"), ("Conexão", "USB-A"), ("Drivers", "50 mm"), ("Microfone", "Direcional")),
        Item("teclado-forge-k75", "Teclado Mecânico Forge K75", "Layout compacto com switches táteis e iluminação configurável para jogos e produtividade.",
            "teclados", 339.90m, 399.90m, 31, true, 2, "teclado", 3, ("Layout", "75% · ABNT2"), ("Switches", "Táteis hot-swap"), ("Conexão", "USB-C"), ("Iluminação", "RGB por tecla")),
        Item("mouse-pulse-m8", "Mouse Gamer Pulse M8", "Sensor de alta precisão, design ergonômico e conexão sem fio de baixa latência.",
            "mouses", 219.90m, 289.90m, 42, true, 3, "mouse", 3, ("Sensor", "26.000 DPI"), ("Conexão", "2,4 GHz e USB-C"), ("Peso", "69 g"), ("Autonomia", "Até 70 h")),
        Item("pc-gamer-voltx", "PC Gamer Volt X", "Desktop para jogar em QHD, com refrigeração a ar, painel lateral de vidro e iluminação âmbar.",
            "computadores", 6599.90m, 7299.90m, 8, true, 4, "pc", 3, ("Processador", "Ryzen 7 7700"), ("Vídeo", "Radeon RX 7800 XT"), ("Memória", "32 GB DDR5"), ("Armazenamento", "SSD NVMe de 1 TB")),
        Item("monitor-apex-q27", "Monitor Gamer Apex Q27", "Tela QHD IPS de 27 polegadas e taxa de atualização de 180 Hz para movimento fluido.",
            "monitores", 1499.90m, null, 19, true, 5, "monitor", 3, ("Resolução", "2560 × 1440"), ("Painel", "IPS de 27 pol."), ("Frequência", "180 Hz"), ("Entradas", "HDMI e DisplayPort")),
        Item("gpu-vector-rx", "Placa de Vídeo Vector RX", "Placa dedicada com refrigeração por duas ventoinhas e 16 GB de memória para jogos em QHD.",
            "hardware", 2899.90m, 3199.90m, 13, true, 6, "gpu", 2, ("Memória", "16 GB GDDR6"), ("Barramento", "PCIe 4.0"), ("Saídas", "HDMI e DisplayPort"), ("Fonte indicada", "650 W")),
        Item("console-nexus-s", "Console Nexus S", "Console digital com SSD, controle sem fio e suporte a jogos em até 120 quadros por segundo.",
            "consoles", 3499.90m, null, 9, false, 7, "console", 3, ("Armazenamento", "SSD de 1 TB"), ("Saída de vídeo", "Até 4K"), ("Controle", "Sem fio, incluso"), ("Conexão", "Wi-Fi e Ethernet")),
        Item("notebook-ion-16", "Notebook Gamer Ion 16", "Notebook de 16 polegadas com GPU dedicada, SSD NVMe e teclado retroiluminado.",
            "computadores", 7299.90m, null, 6, false, 8, "notebook", 3, ("Tela", "16 pol. · 165 Hz"), ("Vídeo", "RTX 4060"), ("Memória", "16 GB DDR5"), ("Armazenamento", "SSD de 1 TB")),
        Item("controle-nexus-pro", "Controle Nexus Pro", "Controle sem fio com gatilhos ajustáveis e sensores magnéticos nos analógicos.",
            "consoles", 359.90m, 409.90m, 0, false, 9, "controle", 3, ("Conexão", "Bluetooth e USB-C"), ("Analógicos", "Efeito Hall"), ("Bateria", "Até 20 h"), ("Compatibilidade", "PC e Nexus S"))
    ];

    private static Product Item(string slug, string name, string description, string category, decimal price,
        decimal? previous, int stock, bool featured, int order, string image, int angles,
        params (string Key, string Value)[] specs) =>
        new()
        {
            Slug = slug, Name = name, Brand = "ElectroStore", Description = description, CategorySlug = category,
            Price = price, CompareAtPrice = previous, Stock = stock, Featured = featured, SortOrder = order,
            Images = Enumerable.Range(1, angles).Select(x => $"/media/{image}-{x}.webp").ToArray(),
            Specifications = specs.ToDictionary(x => x.Key, x => x.Value)
        };
}
