import {Component,type ReactNode} from "react";
export class RouteBoundary extends Component<{children:ReactNode;routeKey:string},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidUpdate(previous:{routeKey:string}){if(previous.routeKey!==this.props.routeKey&&this.state.failed)this.setState({failed:false});}
 render(){return this.state.failed?<section className="campaign-panel" role="alert"><h2>Unable to load this workspace</h2><p>Your saved campaign and character data have not been deleted. Try again or reload the page.</p><button className="campaign-button" type="button" onClick={()=>this.setState({failed:false})}>Try again</button><button type="button" className="campaign-button" onClick={()=>window.location.reload()}>Reload</button></section>:this.props.children;}
}
