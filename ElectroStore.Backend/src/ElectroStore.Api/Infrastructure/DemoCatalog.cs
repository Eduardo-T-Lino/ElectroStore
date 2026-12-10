using ElectroStore.Api.Features.Categories;
using ElectroStore.Api.Features.Products;

namespace ElectroStore.Api.Infrastructure;

internal static class DemoCatalog
{
    public static Category[] Categories =>
    [
        new("computadores", "Computadores", 1), new("teclados", "Teclados", 2), new("mouses", "Mouses", 3),
        new("monitores", "Monitores", 4), new("hardware", "Hardware", 5), new("consoles", "Consoles", 6),
        new("audio", "Áudio", 7), new("colecionaveis", "Colecionáveis", 8)
    ];

    // Slugs e nomes de mídia existentes também são usados pelos carrinhos salvos.
    public static Product[] Products() =>
    [
        Item("headset-volt-h7", "Headset Gamer Volt H7", "Áudio virtual 7.1 com microfone articulável e almofadas macias para longas sessões de jogo.",
            "audio", 279.90m, 349.90m, 28, true, 1, "headset", 3, ("Áudio", "Surround virtual 7.1"), ("Conexão", "USB-A"), ("Drivers", "50 mm"), ("Microfone", "Direcional")),
        Item("teclado-forge-k75", "Teclado Mecânico Forge K75", "Layout compacto com switches táteis e iluminação configurável para jogos e produtividade.",
            "teclados", 339.90m, 399.90m, 31, true, 2, "teclado", 3, ("Layout", "75% · ABNT2"), ("Switches", "Táteis hot-swap"), ("Conexão", "USB-C"), ("Iluminação", "RGB por tecla")),
        Item("mouse-pulse-m8", "Mouse Gamer Pulse M8", "Sensor de alta precisão, design ergonômico e conexão sem fio de baixa latência.",
            "mouses", 219.90m, 289.90m, 42, true, 3, "mouse", 3, ("Sensor", "26.000 DPI"), ("Conexão", "2,4 GHz e USB-C"), ("Peso", "69 g"), ("Autonomia", "Até 70 h")),
        Item("pc-gamer-voltx", "PC Gamer Volt X", "Desktop para jogar em QHD, com refrigeração a ar e painel lateral de vidro.",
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
            "consoles", 359.90m, 409.90m, 0, false, 9, "controle", 3, ("Conexão", "Bluetooth e USB-C"), ("Analógicos", "Efeito Hall"), ("Bateria", "Até 20 h"), ("Compatibilidade", "PC e Nexus S")),
        Item("ssd-flux-nv2", "SSD Flux NV2 2 TB", "Armazenamento NVMe para a biblioteca de jogos e os arquivos do dia a dia.",
            "hardware", 649.90m, 719.90m, 34, false, 10, "ssd", 1, ("Capacidade", "2 TB"), ("Formato", "M.2 2280"), ("Interface", "PCIe 4.0 x4"), ("Leitura sequencial", "Até 7.000 MB/s")),
        Item("memoria-arc-ddr5", "Memória Arc DDR5 32 GB", "Kit de dois módulos para jogar, editar e manter vários aplicativos abertos.",
            "hardware", 589.90m, null, 21, false, 11, "memoria", 1, ("Capacidade", "2 × 16 GB"), ("Padrão", "DDR5"), ("Velocidade", "6.000 MT/s"), ("Latência", "CL36")),
        Item("fonte-core-750", "Fonte Modular Core 750 W", "Fonte modular com potência para montar um PC gamer com placa de vídeo dedicada.",
            "hardware", 519.90m, 599.90m, 16, false, 12, "fonte", 1, ("Potência", "750 W"), ("Formato", "ATX"), ("Cabeamento", "Totalmente modular"), ("Ventoinha", "120 mm")),
        Item("placa-mae-atlas-b650", "Placa-mãe Atlas B650", "Plataforma AM5 para um PC gamer com memória DDR5 e SSD NVMe.",
            "hardware", 1099.90m, null, 11, false, 13, "placa-mae", 1, ("Socket", "AM5"), ("Chipset", "B650"), ("Formato", "ATX"), ("Memória", "4 slots DDR5")),
        Item("cooler-frost-twin", "Air Cooler Frost Twin", "Duas torres de dissipação com ventoinhas PWM para resfriar o processador.",
            "hardware", 299.90m, null, 23, false, 14, "cooler", 1, ("Construção", "Dupla torre"), ("Ventoinhas", "2 × 120 mm PWM"), ("Altura", "155 mm"), ("Soquetes", "AM4, AM5, LGA1700")),
        Item("pelucia-raposa-volt", "Pelúcia Raposa Volt", "Uma raposa de pelúcia para acompanhar seu setup.",
            "colecionaveis", 79.90m, null, 24, false, 15, "pelucia", 1, ("Altura", "20 cm"), ("Material externo", "Poliéster")),
        Item("booster-reinos-de-voltagem", "Booster Reinos de Voltagem", "Pacote lacrado com cartas sortidas da coleção fictícia Reinos de Voltagem.",
            "colecionaveis", 19.90m, null, 45, false, 16, "cartas", 1, ("Conteúdo", "8 cartas sortidas"), ("Edição", "Reinos de Voltagem")),
        Item("figura-robo-pixel", "Figura Robô Pixel", "Robô em miniatura com base para exposição na mesa ou na prateleira.",
            "colecionaveis", 99.90m, 119.90m, 14, false, 17, "figura", 1, ("Altura", "12 cm"), ("Material", "ABS"), ("Base", "Inclusa"))
    ];

    private static Product Item(string slug, string name, string description, string category, decimal price,
        decimal? previous, int stock, bool featured, int order, string image, int angles,
        params (string Key, string Value)[] specs) =>
        new()
        {
            Slug = slug, Name = name, Brand = "ElectroStore", Description = description, CategorySlug = category,
            Price = price, CompareAtPrice = previous, Stock = stock, Featured = featured, SortOrder = order,
            Condition = slug == "controle-nexus-pro" ? "refurbished" : "new",
            Details = About(slug),
            Images = Enumerable.Range(1, angles).Select(x => $"/media/{image}-{x}.webp").ToArray(),
            Specifications = specs.ToDictionary(x => x.Key, x => x.Value)
        };

    private static string About(string slug) => slug switch
    {
        "headset-volt-h7" => "O Volt H7 foi pensado para quem alterna entre partidas em equipe, chamadas e música. O arco acolchoado distribui a pressão e o microfone articulável pode ser afastado quando você só quiser ouvir. A conexão USB-A dispensa um conector separado para o microfone.",
        "teclado-forge-k75" => "O formato de 75% mantém as setas e as teclas de função ao alcance e libera espaço para o mouse. Os switches táteis dão retorno a cada digitação e podem ser trocados individualmente por modelos compatíveis, sem solda.",
        "mouse-pulse-m8" => "O Pulse M8 foi pensado para movimentos rápidos sem puxar um cabo pela mesa. Use o receptor de 2,4 GHz para jogar ou conecte o cabo USB-C para recarregar. Os botões laterais ficam ao alcance do polegar.",
        "pc-gamer-voltx" => "O Volt X combina um processador de oito núcleos com uma placa de vídeo dedicada para jogos em QHD. O painel de vidro deixa os componentes visíveis, e o SSD NVMe agiliza o acesso à biblioteca. Verifique as portas do seu monitor antes de montar o conjunto.",
        "monitor-apex-q27" => "A área de 27 polegadas oferece espaço para jogar e manter duas janelas lado a lado. O painel IPS mantém a imagem legível em ângulos variados. Para alcançar 180 Hz, confirme a conexão compatível e selecione a frequência no sistema.",
        "gpu-vector-rx" => "As duas ventoinhas ajudam a dissipar calor durante sessões prolongadas. A memória de 16 GB oferece espaço para texturas de alta resolução. Antes do upgrade, confira o comprimento disponível no gabinete e os conectores da fonte.",
        "console-nexus-s" => "O Nexus S foi projetado para jogos digitais. O controle sem fio já acompanha a caixa, e o SSD reduz o tempo de abertura de jogos instalados. Resolução e taxa de quadros dependem do jogo e da tela.",
        "notebook-ion-16" => "O Ion 16 reúne tela de alta frequência e vídeo dedicado em um computador que pode acompanhar você entre a mesa e outros ambientes. Para sessões longas de jogo, conecte a fonte original.",
        "controle-nexus-pro" => "Os analógicos usam sensores magnéticos e os gatilhos podem ser ajustados para respostas mais curtas. A versão recondicionada foi testada para funcionamento e pode apresentar marcas leves de uso.",
        "ssd-flux-nv2" => "Instale os jogos que você mais abre em uma unidade rápida, com espaço para arquivos grandes. Confira se a placa-mãe aceita módulos M.2 2280 NVMe. O desempenho depende da interface e do resfriamento disponíveis.",
        "memoria-arc-ddr5" => "Os módulos foram pensados para instalação em par. Consulte o manual da placa-mãe para escolher os slots e conferir o perfil de velocidade compatível com a sua plataforma.",
        "fonte-core-750" => "Conecte apenas os cabos necessários para deixar espaço livre no gabinete. Confira as conexões da placa de vídeo e use os cabos fornecidos com esta fonte.",
        "placa-mae-atlas-b650" => "A Atlas B650 oferece quatro slots DDR5 e conexões para armazenamento NVMe. Confira a versão de BIOS indicada para o seu processador e o espaço para uma placa ATX no gabinete.",
        "cooler-frost-twin" => "As duas torres aumentam a área de dissipação, enquanto as ventoinhas ajustam a rotação conforme a temperatura. Confira a altura disponível no gabinete e o espaço ao redor dos módulos de memória.",
        "pelucia-raposa-volt" => "Com acabamento macio e orelhas bordadas, a raposa foi pensada para decorar a estante ou fazer companhia ao lado do monitor. Para limpar, use um pano levemente úmido.",
        "booster-reinos-de-voltagem" => "Cada pacote traz oito cartas sortidas com ilustrações do universo fictício Reinos de Voltagem. O conteúdo varia de um pacote para outro e pode incluir cartas repetidas.",
        "figura-robo-pixel" => "O Robô Pixel vem com uma base própria para ficar em pé na prateleira. O acabamento combina peças claras e escuras com detalhes azuis.",
        _ => throw new ArgumentOutOfRangeException(nameof(slug)),
    };
}
