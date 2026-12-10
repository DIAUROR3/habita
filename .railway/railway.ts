import { defineRailway, project, service } from "railway/iac";

export default defineRailway(({ projectName }) => project(projectName, {
  variables: { managed: false },
  resources: [
    service("habita", {
      build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
      preDeploy: "npm run db:deploy",
      start: "npm start",
      healthcheck: "/api/categories",
      healthcheckTimeout: 60,
    }),
  ],
}));
