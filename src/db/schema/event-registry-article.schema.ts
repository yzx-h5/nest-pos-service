import { Schema, model } from 'mongoose';
import { EventRegistryArticleModel } from '@/domain/event-registry';

const EVENT_REGISTRY_ARTICLE_NAME = 'EventRegistryArticle';

const SourceSchema = new Schema(
  {
    uri: { type: String },
    dataType: { type: String },
    title: { type: String },
  },
  { _id: false },
);

const AuthorSchema = new Schema(
  {
    uri: { type: String },
    name: { type: String },
    type: { type: String },
    isAgency: { type: Boolean },
  },
  { _id: false },
);

export const EventRegistryArticleSchema = new Schema<EventRegistryArticleModel>(
  {
    uri: {
      type: String,
      required: true,
      unique: true,
    },
    lang: { type: String },
    isDuplicate: { type: Boolean },
    date: { type: String },
    time: { type: String },
    dateTime: { type: String },
    dateTimePub: { type: String },
    dataType: { type: String },
    sim: { type: Number },
    url: { type: String },
    title: { type: String },
    body: { type: String },
    source: { type: SourceSchema },
    authors: { type: [AuthorSchema] },
    image: { type: String },
    eventUri: { type: String },
    sentiment: { type: Number },
    wgt: { type: Number },
    relevance: { type: Number },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: EVENT_REGISTRY_ARTICLE_NAME,
  },
);

EventRegistryArticleSchema.index({ uri: 1 }, { unique: true });
EventRegistryArticleSchema.index({ dateTime: -1 });

export default model<EventRegistryArticleModel>(EVENT_REGISTRY_ARTICLE_NAME, EventRegistryArticleSchema);
