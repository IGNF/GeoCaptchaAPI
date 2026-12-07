import { Schema } from 'mongoose';

/**
 * Shared Mongoose definitions of the `sessions` and `cusers` collections.
 *
 * Used by the API, the maintenance jobs and the seeder so that every consumer works with the same
 * schema. Each definition is meant to be passed, with its options, to `mdb.loadModel()`.
 */

const SCHEMA_OPTIONS = { typeKey: 'type', timestamps: true };

const sessionsDefinition = {
  captcha: {
    type: { type: String, enum: ['kingpin', 'quiz'] },
    challenge: Schema.Types.Mixed,
  },
  ip: String,
  success: { type: Boolean, default: false },
  attempts: { type: Number, default: 0 },
  available: { type: Boolean, default: true },
  begin: { type: Date, default: Date.now },
  end: { type: Date, default: null },
  referer: { type: String, default: null },
  appId: { type: String, default: null },
  visited: { type: Boolean, default: false },
  challengeId: { type: String, default: '' },
  response: { type: Object },
};

const cusersDefinition = {
  appId: { type: String, index: true, unique: true, required: true },
  apiKey: { type: String },
  role: { type: String, required: true },
  referer: { type: Schema.Types.Mixed },
  email: { type: String, index: true, unique: true, required: true },
};

export { sessionsDefinition, cusersDefinition, SCHEMA_OPTIONS };
