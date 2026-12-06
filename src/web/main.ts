import { endpoint } from "./feedbackEndpoint";
import { mount } from "svelte";
import App from "./App.svelte";
import { flushQueue } from "./send";
import "./styles.css";

const target = document.getElementById("app");
if (!target) throw new Error("Missing #app element");

void flushQueue({ fetch, storage: localStorage, endpoint });

mount(App, { target });
