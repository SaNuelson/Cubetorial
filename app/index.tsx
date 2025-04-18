import React, { useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber/native'
import Cube333 from '@/rubiks/Cube333';
import { Vector3 } from 'three';
import Cube333View from '@/rubiks/Cube333View';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

const rotationVector = new Vector3(1, -1, 0).normalize();

export default function App() {

    const [selectedCubelet, setSelectedCubelet] = useState<number|undefined>()

    const startPosition = useSharedValue<Vector3|undefined>(undefined)

    const panGesture = Gesture.Pan()
        .onUpdate((e) => {
            if (startPosition.value !== undefined || selectedCubelet === undefined)
                return;
            startPosition.value = new Vector3(e.x, e.y, 0);
        })
        .onEnd((e) => {
            if (startPosition.value === undefined || selectedCubelet === undefined)
                return;

            const delta = new Vector3(e.x - startPosition.value!.x, e.y - startPosition.value!.y);

            console.log(`Pan gesture: ${selectedCubelet} - ${delta.x}, ${delta.y}`);
        })

    return (
        <GestureDetector gesture={panGesture}>
            <Canvas>
                <ambientLight intensity={Math.PI / 2} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} decay={0} intensity={Math.PI} />
                <pointLight position={[-10, -10, -10]} decay={0} intensity={Math.PI} />
                <Cube333View
                    onCubeSelected={setSelectedCubelet}/>
            </Canvas>
        </GestureDetector>
    )
}
