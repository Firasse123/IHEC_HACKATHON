var PARM_HANDLER_INSTRUMENT="handlerInstrument";
var PARM_HANDLER_INDEXSECTORIAL="handlerIndexSectorial";
var PARM_HANDLER_INDEXREFERENCE="handlerIndexReference";
var PARM_IS_INSTRUMENT="isInstrument";
var PARM_IS_INDEXSECTORIAL="isIndexSectorial";
var PARM_IS_INDEXREFERENCE="isIndexReference";
var PARM_IS_RECAP="isRecap";
var PARM_IS_TIKER="isTiker";
var PARM_HANDLER_CONTROLER="handlerControler";
// *************************
var PARM_GROUP="group";
var PARM_TIKER="Tiker";
var PARM_INSTRUMENTS="instruments";
var PARM_INSTRUMENT_IDS="instrumentIds";
var PARM_INDEXSECTORIAL="indexSectorial";
var PARM_INDEXREFERENCE="indexReference";
var PARM_RECAP="recap";
var PARM_MESSAGE_ID="messageId";
var PARM_ARGUMENT="argument";
// ******************************************
PARM_INFO_SESSION_TRADING_DATE="tradingDate";
PARM_INFO_SESSION_TRADING_TIME="tradingTime";
PARM_INFO_SESSION_STATE="state";
PARM_INFO_SESSION_LAST_INSTRUMENT_ORDER="lastInstrumentOrder";
PARM_INFO_SESSION_LAST_INSTRUMENT_TIME="lastInstrumentTime";
// ******************************************
var MESSAGE_START_SESSION_ID="0001";
var MESSAGE_INIT_SESSION_ID="0002";
var MESSAGE_STATE_GROUP_ID="0003";
// ******************************************
var CLT_INIT_VALUES="/bvmt/initValues";
var CLT_SEND_MESSAGE="/bvmt/message";
var CLT_UPDATE_INSTRUMENT="/bvmt/update/instrument";
var CLT_UPDATE_INDEX_SECTORIAL="/bvmt/update/indexSectorial";
var CLT_UPDATE_INDEX_REFERENCE="/bvmt/update/indexReference";
var CLT_UPDATE_RECAP="/bvmt/update/recap";
// -----------------ACTION INIT--------------------------------
var ACTION_INIT_VALUES="initValues";
var ACTION_INIT_INSTRUMENT="initInstrument";
var ACTION_INIT_INDEX_SECTORIAL="initIndexSectorial";
var ACTION_INIT_TIKER="initTiker";
var ACTION_INIT_INDEX_REFERENCE="initIndexReference";
var ACTION_INIT_REACP="initRecap";
var ACTION_SEND_MESSAGE="sendMessage";
// -----------------ACTION UPDATE--------------------------------
var ACTION_UPDATE_INSTRUMENT="uinsterement";
var ACTION_UPDATE_INDEX_REFERENCE="uindexReference";
var ACTION_UPDATE_INDEX_SECTORIAL="uindexSectorial";
var ACTION_UPDATE_RECAP="urecap";
function BvmtClientApi(){
	var _self=this;
	this.wasConnected=false;
	this.connected=false;
	this.disconnecting;
	this.actionListeners={};
	jQuery.cometd.websocketEnabled=false;
	jQuery.cometd.unregisterTransport('websocket');
	jQuery(document).ready(function(){
		jQuery(window).unload(function(){
			_self.disconnect();
		});
	});
	this.connect=function(userId,useServer,handlerConnectControler,options){
		if(options)
			this.setOption(options);
		this.disconnecting=false;
		this.userId=userId;
		this.useServer=useServer;
		this.handlerConnectControler=handlerConnectControler;
		if(!useServer||useServer.length==0) {
			alert('Please enter a server address');
			return;
		}
		jQuery.cometd.configure({url:useServer});
		jQuery.cometd.addListener('/meta/handshake',_self.metaHandshake);
		jQuery.cometd.addListener('/meta/connect',_self.metaConnect);
		setTimeout(function(){
			jQuery.cometd.handshake({ext:{userId:userId}});
		},0);
	};
	this.setOption=function(options){
		if(!this.OptionValue)
			this.OptionValue={};
		if(options[PARM_GROUP])
			this.OptionValue[PARM_GROUP]=options[PARM_GROUP];
		if(options[PARM_IS_INSTRUMENT])
			this.OptionValue[PARM_IS_INSTRUMENT]=true;
		if(options[PARM_IS_INDEXSECTORIAL])
			this.OptionValue[PARM_IS_INDEXSECTORIAL]=true;
		if(options[PARM_IS_INDEXREFERENCE])
			this.OptionValue[PARM_IS_INDEXREFERENCE]=true;
		if(options[PARM_IS_RECAP])
			this.OptionValue[PARM_IS_RECAP]=true;
		if(options[PARM_IS_TIKER])
			this.OptionValue[PARM_IS_TIKER]=true;
		_self.handlerControler=options[PARM_HANDLER_CONTROLER];
	};
	this.onInit=function(options){
		if(options)
			this.setOption(options);
		jQuery.cometd.startBatch();
		_self.publishMessage("onInitAction",_self.OptionValue);
		jQuery.cometd.endBatch();
	};
	this.reload=function(options){
		optionsV={};
		if(options[PARM_GROUP])
			optionsV[PARM_GROUP]=options[PARM_GROUP];
		if(options[PARM_IS_INSTRUMENT])
			optionsV[PARM_IS_INSTRUMENT]=true;
		if(options[PARM_IS_INDEXSECTORIAL])
			optionsV[PARM_IS_INDEXSECTORIAL]=true;
		if(options[PARM_IS_INDEXREFERENCE])
			optionsV[PARM_IS_INDEXREFERENCE]=true;
		if(options[PARM_IS_RECAP])
			this.OptionValue[PARM_IS_RECAP]=true;
		if(options[PARM_IS_TIKER])
			this.OptionValue[PARM_IS_TIKER]=true;
		jQuery.cometd.startBatch();
		_self.publishMessage("onInitAction",optionsV);
		jQuery.cometd.endBatch();
	};
	this.bvmtControler=function(message){
		if(message.data.actionToServer==ACTION_INIT_VALUES) {
		 	_self.onInit();
		} else if(message.data.action==ACTION_INIT_VALUES) {
			if(message.data.value[PARM_INSTRUMENT_IDS]) {
				_self.instrumentIds=message.data.value[PARM_INSTRUMENT_IDS];
				delete message.data.value[PARM_INSTRUMENT_IDS];
			}
			if(message.data.value[PARM_TIKER]) {
				_self.handlerControler(ACTION_INIT_TIKER,message.data.value[PARM_TIKER],message.data.infoSession);
			}
			if(message.data.value[PARM_INSTRUMENTS]) {
				_self.handlerControler(ACTION_INIT_INSTRUMENT,message.data.value[PARM_INSTRUMENTS],message.data.infoSession);
			}
			if(message.data.value[PARM_INDEXSECTORIAL]) {
				_self.handlerControler(ACTION_INIT_INDEX_SECTORIAL,message.data.value[PARM_INDEXSECTORIAL],message.data.infoSession);
			}
			if(message.data.value[PARM_INDEXREFERENCE]) {
				_self.handlerControler(ACTION_INIT_INDEX_REFERENCE,message.data.value[PARM_INDEXREFERENCE],message.data.infoSession);
			}
			if(message.data.value[PARM_RECAP]) {
				_self.handlerControler(ACTION_INIT_REACP,message.data.value[PARM_RECAP],message.data.infoSession);
			}
		} else if(message.data.action==ACTION_SEND_MESSAGE) {
			_self.handlerControler(message.data.action,message.data.value,message.data.infoSession);
		} else if(message.data.action==ACTION_UPDATE_INSTRUMENT) {
			if(_self.instrumentIds.indexOf(message.data.value.id)>0)
				_self.handlerControler(message.data.action,message.data.value.row,message.data.infoSession);
		} else {
			_self.handlerControler(message.data.action,message.data.value,message.data.infoSession);
		}
	};
	this.disconnect=function(){
		jQuery.cometd.startBatch();
		_self.publishMessage('disconnect');
		_self.removeAllActionListener();
		jQuery.cometd.disconnect();
		_self.OptionValue=null;
		_self.disconnecting=true;
		jQuery.cometd.endBatch();
	};
	this.removeActionListener=function(action){
		if(_self.actionListeners[action]) {
			jQuery.cometd.unsubscribe(this.actionListeners[action]);
			delete _self.actionListeners[action];
		}
	};
	this.addActionListener=function(action,handler){
		if(!_self.actionListeners[action]) {
			_self.actionListeners[action]=jQuery.cometd.subscribe(action,handler);
		}
	};
	this.removeAllActionListener=function(){
		_self.removeActionListener(CLT_INIT_VALUES);
		_self.removeActionListener(CLT_SEND_MESSAGE);
		if(this.OptionValue[PARM_IS_INSTRUMENT])
			_self.removeActionListener(CLT_UPDATE_INSTRUMENT);
		if(this.OptionValue[PARM_IS_INDEXSECTORIAL])
			_self.removeActionListener(CLT_UPDATE_INDEX_SECTORIAL);
		if(this.OptionValue[PARM_IS_INDEXREFERENCE])
			_self.removeActionListener(CLT_UPDATE_INDEX_REFERENCE);
		if(this.OptionValue[PARM_IS_RECAP])
			_self.removeActionListener(CLT_UPDATE_RECAP);
	};
	this.addActionAllListener=function(){
		_self.addActionListener(CLT_INIT_VALUES,_self.bvmtControler);
		_self.addActionListener(CLT_SEND_MESSAGE,_self.bvmtControler);
		if(this.OptionValue[PARM_IS_INSTRUMENT])
			_self.addActionListener(CLT_UPDATE_INSTRUMENT,_self.bvmtControler);
		if(this.OptionValue[PARM_IS_INDEXSECTORIAL])
			_self.addActionListener(CLT_UPDATE_INDEX_SECTORIAL,_self.bvmtControler);
		if(this.OptionValue[PARM_IS_INDEXREFERENCE])
			_self.addActionListener(CLT_UPDATE_INDEX_REFERENCE,_self.bvmtControler);
		if(this.OptionValue[PARM_IS_RECAP])
			_self.addActionListener(CLT_UPDATE_RECAP,_self.bvmtControler);
	};
	this.connectControler=function(type){
		if(_self.handlerConnectControler)
			_self.handlerConnectControler(type);
	};
	this.publishMessage=function(command,value){
		var data={userId:_self.userId,
		command:command};
		if(!value) {
			value={};
		}
		data["value"]=value;
		jQuery.cometd.publish("/bvmt/process",data);
	};
	this.metaConnect=function(message){
		if(jQuery.cometd.isDisconnected()) {
			_self.connected=false;
			_self.connectControler(1);
		} else {
			_self.wasConnected=_self.connected;
			_self.connected=message.successful===true;
			if(!this.wasConnected&&_self.connected) {
				_self.connectControler(0);
			} else if(_self.wasConnected&&!_self.connected) {
				_self.connectControler(2);
			}
		}
	};
	this.metaHandshake=function(message){
		if(message.successful) {
			jQuery.cometd.startBatch();
			_self.removeAllActionListener();
			_self.addActionAllListener();
			setTimeout(function(){
				_self.onInit();
			},0);
			jQuery.cometd.endBatch();
		} else {
			_self.connectControler(2);
		}
	};
}
