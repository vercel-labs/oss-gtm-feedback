"use server";

import { start } from "workflow/api";
import { z } from "zod";

import { authActionClient } from "@/lib/actions/clients/auth";
import { updateSfdcDataWorkflow } from "@/workflows/update-sfdc-data";

const inputSchema = z.object({});

export const syncSalesforceData = authActionClient
  .metadata({ actionName: "syncSalesforceData", entity: "account" })
  .inputSchema(inputSchema)
  .action(async ({ ctx: { user: _user } }) => {
    try {
      // Start the workflow
      const workflow = await start(updateSfdcDataWorkflow);
      console.log(workflow);

      return {
        success: true,
        data: {
          runId: workflow.runId,
        },
      };
    } catch (error) {
      console.error("Error starting Salesforce sync workflow:", error);
      throw new Error("Failed to start Salesforce sync workflow");
    }
  });
