FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /source
COPY src/ElectroStore.Api/ElectroStore.Api.csproj src/ElectroStore.Api/
RUN dotnet restore src/ElectroStore.Api/ElectroStore.Api.csproj
COPY src/ src/
RUN dotnet publish src/ElectroStore.Api/ElectroStore.Api.csproj -c Release -o /publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /publish .
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "ElectroStore.Api.dll"]
