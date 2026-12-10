using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace ElectroStore.Api.Shared;

internal sealed class OpenApiContract : IOpenApiDocumentTransformer
{
    public Task TransformAsync(OpenApiDocument document, OpenApiDocumentTransformerContext context, CancellationToken cancellationToken)
    {
        document.Info.Title = "ElectroStore API";
        document.Info.Version = "v1";
        document.Info.Description = "Catálogo, frete simulado, avaliações de compradores, conta, carrinho e pedidos com pagamento simulado.";
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT",
            Description = "Use o accessToken retornado pela operação de login."
        };

        foreach (var description in context.DescriptionGroups.SelectMany(group => group.Items))
        {
            var metadata = description.ActionDescriptor.EndpointMetadata;
            if (!metadata.OfType<IAuthorizeData>().Any() || metadata.OfType<IAllowAnonymous>().Any() ||
                description.HttpMethod is null || description.RelativePath is null ||
                !document.Paths.TryGetValue("/" + description.RelativePath, out var path) ||
                path.Operations is null ||
                !path.Operations.TryGetValue(new HttpMethod(description.HttpMethod), out var operation))
                continue;

            operation.Security ??= [];
            operation.Security.Add(new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", document)] = [] });
        }
        return Task.CompletedTask;
    }
}
