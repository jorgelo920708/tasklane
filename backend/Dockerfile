FROM mcr.microsoft.com/dotnet/sdk:10.0.404 AS build
WORKDIR /source
COPY global.json Directory.Build.props TaskLane.sln ./
COPY backend ./backend
RUN dotnet restore backend/TaskLane.Api --locked-mode
RUN dotnet publish backend/TaskLane.Api -c Release --no-restore -o /app
FROM mcr.microsoft.com/dotnet/aspnet:10.0.15
USER root
RUN apt-get update && apt-get install -y --no-install-recommends curl && apt-get clean
WORKDIR /app
COPY --from=build /app ./
RUN mkdir /keys && chown app:app /keys
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "TaskLane.Api.dll"]
