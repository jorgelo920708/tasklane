FROM mcr.microsoft.com/dotnet/sdk:10.0.404 AS build
WORKDIR /source
COPY global.json Directory.Build.props TaskLane.sln ./
COPY backend ./backend
RUN dotnet restore backend/TaskLane.Api --locked-mode
RUN dotnet publish backend/TaskLane.Api -c Release --no-restore -o /app
FROM mcr.microsoft.com/dotnet/aspnet:10.0.15
USER root
RUN apt-get update && apt-get install -y --no-install-recommends curl gosu && apt-get clean
WORKDIR /app
COPY --from=build /app ./
COPY backend/entrypoint.sh /entrypoint.sh
RUN mkdir /keys && chown app:app /keys && chmod +x /entrypoint.sh
USER app
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
CMD ["dotnet", "TaskLane.Api.dll"]
