type Observer = (message: string) => void;

class Newsletter {
  private observers: Observer[] = [];

  subscribe(observer: Observer) {
    this.observers.push(observer);
  }

  publish(message: string) {
    this.observers.forEach((observer) => observer(message));
  }
}

const newsletter = new Newsletter();
newsletter.subscribe((m) => console.log("Email:", m));
newsletter.subscribe((m) => console.log("Slack:", m));
newsletter.publish("New article is live");
