import { getParameter } from '@gatling.io/core';
import targetEnvResolver from './targetenvresolver.js';

// Define the target environment (default: DEV)
// Reference: https://docs.gatling.io/guides/passing-parameters/#javascript
export const targetEnv = getParameter('targetEnv', 'DEV');

// Load testing configuration
export const vu = parseInt(getParameter('vu', '1'));
export const duration = parseInt(getParameter('durationMinutes', 1));
export const ramp_duration = parseInt(getParameter('rampDurationMinutes', 1));
export const testType = getParameter('testType', 'stress');

// Resolve environment-specific configurations
const targetObj = targetEnvResolver(targetEnv);
export const baseUrl = targetObj.baseUrl;
export const appsFeederFile = targetObj.usersFeederFile;
