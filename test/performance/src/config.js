import { getParameter } from '@gatling.io/core';
import targetEnvResolver from './targetenvresolver.js';
import { Buffer } from 'buffer';

// Define the target environment (default: DEV)
// Reference: https://docs.gatling.io/guides/passing-parameters/#javascript
export const targetEnv = getParameter('targetEnv', 'DEV');

// scénario configuration
export const scenarioUsed = getParameter('scenario', 'scnAPILoad');

// Load testing configuration

// vu starting point
export const vu0 = parseInt(getParameter('vu0', '1'));
// vu target point
export const vu = parseInt(getParameter('vu', '1'));
// number of ramps for capacity test
export const nblevels = parseInt(getParameter('nblevels', '1'));

export const duration = parseInt(getParameter('durationMinutes', 1));
export const ramp_duration = parseInt(getParameter('rampDurationMinutes', 1));
export const testType = getParameter('testType', 'stress');

// Resolve environment-specific configurations
const targetObj = targetEnvResolver(targetEnv);
export const baseUrl = targetObj.baseUrl;
export const clientAppsFeederFile = targetObj.clientAppsFeederFile;

const infos = {
  angle: 0,
  h: '',
};
const stringJson = JSON.stringify(infos);
const stringBuffer = Buffer.from(stringJson);
export const challengeValue = stringBuffer.toString('base64');
